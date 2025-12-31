import { eq, and, SQL, like, sql, desc } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import {
  rentals,
  rentalItems,
  insertRentalSchema,
  updateRentalSchema,
  insertRentalItemSchema,
  updateRentalItemSchema,
  vehicles,
  customers,
  drivers,
} from "./shared/schema";
import type {
  Rental,
  InsertRental,
  UpdateRental,
  RentalItem,
  InsertRentalItem,
  UpdateRentalItem,
} from "./shared/schema";

export type RentalWithDetails = Rental & {
  customer: typeof customers.$inferSelect;
  items: (RentalItem & {
    vehicle: typeof vehicles.$inferSelect;
    driver: typeof drivers.$inferSelect;
  })[];
};

export class RentalManager {
  async createRental(data: InsertRental): Promise<Rental> {
    const db = await getDb();
    const validated = insertRentalSchema.parse(data);
    const [rental] = await db.insert(rentals).values(validated).returning();
    return rental;
  }

  async createRentalItem(data: InsertRentalItem & { rentalType: string; startDate: Date; endDate?: Date | null }): Promise<RentalItem> {
    const db = await getDb();

    // 获取车辆信息
    const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, data.vehicleId));
    if (!vehicle) {
      throw new Error("车辆不存在");
    }

    // 计算租金
    let rentAmount: string | null = null;
    const dailyRent = parseFloat(vehicle.dailyRent);
    const monthlyRent = vehicle.monthlyRent ? parseFloat(vehicle.monthlyRent) : null;

    if (data.rentalType === "daily" && data.endDate) {
      // 日租：计算天数 × 日租金
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      rentAmount = (days * dailyRent).toString();
    } else if (data.rentalType === "monthly" && monthlyRent) {
      // 包月：直接使用月租金
      rentAmount = monthlyRent.toString();
    }

    // 创建租赁明细（包含计算的租金）
    const [item] = await db.insert(rentalItems).values({
      rentalId: data.rentalId,
      vehicleId: data.vehicleId,
      driverId: data.driverId,
      startDate: data.startDate,
      endDate: data.endDate,
      rentAmount,
    }).returning();

    // 更新车辆状态为已租
    await db.update(vehicles)
      .set({ status: "rented", updatedAt: new Date() })
      .where(eq(vehicles.id, data.vehicleId));

    // 更新司机状态为忙碌
    await db.update(drivers)
      .set({ status: "busy", updatedAt: new Date() })
      .where(eq(drivers.id, data.driverId));

    return item;
  }

  async getRentals(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<Pick<Rental, "id" | "customerId" | "status" | "rentalType">>;
    startDate?: Date;
    endDate?: Date;
  } = {}): Promise<Rental[]> {
    try {
      const { skip = 0, limit = 100, filters = {}, startDate, endDate } = options;
      const db = await getDb();

      const conditions: SQL[] = [];
      if (filters.id !== undefined) {
        conditions.push(eq(rentals.id, filters.id));
      }
      if (filters.customerId !== undefined) {
        conditions.push(eq(rentals.customerId, filters.customerId));
      }
      if (filters.status !== undefined) {
        conditions.push(eq(rentals.status, filters.status));
      }
      if (filters.rentalType !== undefined) {
        conditions.push(eq(rentals.rentalType, filters.rentalType));
      }

      if (startDate) {
        conditions.push(sql`${rentals.startDate} >= ${startDate}`);
      }
      if (endDate) {
        conditions.push(sql`${rentals.startDate} <= ${endDate}`);
      }

      if (conditions.length > 0) {
        return db
          .select({
            id: rentals.id,
            customerId: rentals.customerId,
            rentalType: rentals.rentalType,
            startDate: rentals.startDate,
            endDate: rentals.endDate,
            deposit: rentals.deposit,
            totalRent: rentals.totalRent,
            status: rentals.status,
            notes: rentals.notes,
            createdAt: rentals.createdAt,
            updatedAt: rentals.updatedAt,
          })
          .from(rentals)
          .where(and(...conditions));
      }

      const result = await db
        .select({
          id: rentals.id,
          customerId: rentals.customerId,
          rentalType: rentals.rentalType,
          startDate: rentals.startDate,
          endDate: rentals.endDate,
          deposit: rentals.deposit,
          totalRent: rentals.totalRent,
          status: rentals.status,
          notes: rentals.notes,
          createdAt: rentals.createdAt,
          updatedAt: rentals.updatedAt,
        })
        .from(rentals);

      console.log("getRentals result length:", result.length);
      return result;
    } catch (error) {
      console.error("Error in getRentals:", error);
      throw error;
    }
  }

  async getRentalById(id: string): Promise<Rental | null> {
    const db = await getDb();
    const [rental] = await db.select().from(rentals).where(eq(rentals.id, id));
    return rental || null;
  }

  async getRentalWithDetails(id: string): Promise<RentalWithDetails | null> {
    const db = await getDb();

    const [rental] = await db.select().from(rentals).where(eq(rentals.id, id));
    if (!rental) return null;

    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, rental.customerId));

    const items = await db
      .select({
        id: rentalItems.id,
        rentalId: rentalItems.rentalId,
        vehicleId: rentalItems.vehicleId,
        driverId: rentalItems.driverId,
        startDate: rentalItems.startDate,
        endDate: rentalItems.endDate,
        rentAmount: rentalItems.rentAmount,
        createdAt: rentalItems.createdAt,
        vehicle: {
          id: vehicles.id,
          vehicleType: vehicles.vehicleType,
          vehicleName: vehicles.vehicleName,
          purchaseDate: vehicles.purchaseDate,
          status: vehicles.status,
          dailyRent: vehicles.dailyRent,
          monthlyRent: vehicles.monthlyRent,
          description: vehicles.description,
          createdAt: vehicles.createdAt,
          updatedAt: vehicles.updatedAt,
        },
        driver: {
          id: drivers.id,
          idCard: drivers.idCard,
          name: drivers.name,
          age: drivers.age,
          address: drivers.address,
          phone: drivers.phone,
          licenseNumber: drivers.licenseNumber,
          status: drivers.status,
          createdAt: drivers.createdAt,
          updatedAt: drivers.updatedAt,
        },
      })
      .from(rentalItems)
      .innerJoin(vehicles, eq(rentalItems.vehicleId, vehicles.id))
      .innerJoin(drivers, eq(rentalItems.driverId, drivers.id))
      .where(eq(rentalItems.rentalId, rental.id));

    return {
      ...rental,
      customer: customer!,
      items,
    };
  }

  async getRentalsWithDetails(options?: {
    skip?: number;
    limit?: number;
    filters?: Partial<Pick<Rental, "id" | "customerId" | "status" | "rentalType">>;
  }): Promise<RentalWithDetails[]> {
    const { skip = 0, limit = 100, filters = {} } = options || {};
    const db = await getDb();

    const conditions: SQL[] = [];
    if (filters.id !== undefined) {
      conditions.push(eq(rentals.id, filters.id));
    }
    if (filters.customerId !== undefined) {
      conditions.push(eq(rentals.customerId, filters.customerId));
    }
    if (filters.status !== undefined) {
      conditions.push(eq(rentals.status, filters.status));
    }
    if (filters.rentalType !== undefined) {
      conditions.push(eq(rentals.rentalType, filters.rentalType));
    }

    let rentalsList;
    if (conditions.length > 0) {
      rentalsList = await db
        .select()
        .from(rentals)
        .where(and(...conditions))
        .limit(limit)
        .offset(skip);
    } else {
      rentalsList = await db
        .select()
        .from(rentals)
        .limit(limit)
        .offset(skip);
    }

    const results: RentalWithDetails[] = [];

    for (const rental of rentalsList) {
      const rentalWithDetails = await this.getRentalWithDetails(rental.id);
      if (rentalWithDetails) {
        results.push(rentalWithDetails);
      }
    }

    return results;
  }

  async updateRental(id: string, data: UpdateRental): Promise<Rental | null> {
    const db = await getDb();
    const validated = updateRentalSchema.parse(data);
    const [rental] = await db
      .update(rentals)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(rentals.id, id))
      .returning();
    return rental || null;
  }

  async updateRentalItem(id: string, data: UpdateRentalItem): Promise<RentalItem | null> {
    const db = await getDb();
    const validated = updateRentalItemSchema.parse(data);
    const [item] = await db
      .update(rentalItems)
      .set(validated)
      .where(eq(rentalItems.id, id))
      .returning();
    return item || null;
  }

  async deleteRental(id: string): Promise<boolean> {
    const db = await getDb();
    // 先删除关联的租赁明细
    await db.delete(rentalItems).where(eq(rentalItems.rentalId, id));
    // 再删除租赁记录
    const result = await db.delete(rentals).where(eq(rentals.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getRentalItemsByRentalId(rentalId: string): Promise<RentalItem[]> {
    const db = await getDb();
    return db.select().from(rentalItems).where(eq(rentalItems.rentalId, rentalId));
  }

  // 完成租赁（还车）
  async completeRental(
    rentalId: string,
    endDate: Date,
    totalRent: number
  ): Promise<Rental | null> {
    const db = await getDb();
    const [rental] = await db
      .update(rentals)
      .set({
        status: "completed",
        endDate,
        totalRent: totalRent.toString(),
        updatedAt: new Date(),
      })
      .where(eq(rentals.id, rentalId))
      .returning();

    if (rental) {
      // 更新所有租赁明细的结束日期
      await db
        .update(rentalItems)
        .set({ endDate })
        .where(eq(rentalItems.rentalId, rentalId));

      // 获取该租赁的所有租赁明细
      const items = await db
        .select()
        .from(rentalItems)
        .where(eq(rentalItems.rentalId, rentalId));

      // 更新所有相关车辆的状态为可用
      for (const item of items) {
        await db
          .update(vehicles)
          .set({ status: "available", updatedAt: new Date() })
          .where(eq(vehicles.id, item.vehicleId));
      }

      // 更新所有相关司机的状态为可用
      for (const item of items) {
        await db
          .update(drivers)
          .set({ status: "available", updatedAt: new Date() })
          .where(eq(drivers.id, item.driverId));
      }
    }

    return rental || null;
  }

  // 获取租金统计
  async getRentStatistics(startDate: Date, endDate: Date): Promise<{
    totalRentals: number;
    totalRevenue: string;
    dailyRentals: number;
    monthlyRentals: number;
  }> {
    const db = await getDb();
    const rentalsInRange = await db
      .select()
      .from(rentals)
      .where(
        and(
          sql`${rentals.startDate} >= ${startDate}`,
          sql`${rentals.startDate} <= ${endDate}`,
          eq(rentals.status, "completed")
        )
      );

    const totalRentals = rentalsInRange.length;
    const dailyRentals = rentalsInRange.filter((r) => r.rentalType === "daily").length;
    const monthlyRentals = rentalsInRange.filter((r) => r.rentalType === "monthly").length;
    const totalRevenue = rentalsInRange.reduce((sum, r) => {
      return sum + (parseFloat(r.totalRent || "0") || 0);
    }, 0);

    return {
      totalRentals,
      totalRevenue: totalRevenue.toFixed(2),
      dailyRentals,
      monthlyRentals,
    };
  }

  // 获取车辆租赁情况统计
  async getVehicleRentalStatistics(): Promise<
    Array<{
      vehicleId: string;
      vehicleName: string;
      rentalCount: number;
      totalRevenue: string;
    }>
  > {
    const db = await getDb();

    const result = await db
      .select({
        vehicleId: rentalItems.vehicleId,
        vehicleName: vehicles.vehicleName,
        rentalCount: sql<number>`count(*)`,
        totalRevenue: sql<string>`sum(coalesce(${rentalItems.rentAmount}, '0')::numeric)`,
      })
      .from(rentalItems)
      .innerJoin(vehicles, eq(rentalItems.vehicleId, vehicles.id))
      .groupBy(vehicles.id, vehicles.vehicleName, rentalItems.vehicleId)
      .orderBy(sql`count(*) DESC`);

    return result;
  }
}

export const rentalManager = new RentalManager();
