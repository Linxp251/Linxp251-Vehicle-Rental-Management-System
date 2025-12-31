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

    // 使用事务确保状态一致性
    return await db.transaction(async (tx) => {
      // 获取车辆信息
      const [vehicle] = await tx.select().from(vehicles).where(eq(vehicles.id, data.vehicleId));
      if (!vehicle) {
        throw new Error("车辆不存在");
      }

      // 检查车辆是否可用
      if (vehicle.status !== "available") {
        throw new Error(`车辆当前状态为 ${vehicle.status}，不可租赁`);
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
      const [item] = await tx.insert(rentalItems).values({
        rentalId: data.rentalId,
        vehicleId: data.vehicleId,
        driverId: data.driverId,
        startDate: data.startDate,
        endDate: data.endDate,
        rentAmount,
      }).returning();

      // 更新车辆状态为已租
      await tx.update(vehicles)
        .set({ status: "rented", updatedAt: new Date() })
        .where(eq(vehicles.id, data.vehicleId));

      // 更新司机状态为忙碌
      await tx.update(drivers)
        .set({ status: "busy", updatedAt: new Date() })
        .where(eq(drivers.id, data.driverId));

      return item;
    });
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
        status: rentalItems.status,
        createdAt: rentalItems.createdAt,
        updatedAt: rentalItems.updatedAt,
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

    // 使用事务确保状态一致性
    return await db.transaction(async (tx) => {
      // 获取该租赁的所有租赁明细
      const items = await tx
        .select()
        .from(rentalItems)
        .where(eq(rentalItems.rentalId, id));

      // 恢复所有相关车辆的状态
      for (const item of items) {
        await tx
          .update(vehicles)
          .set({ status: "available", updatedAt: new Date() })
          .where(eq(vehicles.id, item.vehicleId));
      }

      // 恢复所有相关司机的状态
      for (const item of items) {
        await tx
          .update(drivers)
          .set({ status: "available", updatedAt: new Date() })
          .where(eq(drivers.id, item.driverId));
      }

      // 删除关联的租赁明细
      await tx.delete(rentalItems).where(eq(rentalItems.rentalId, id));

      // 删除租赁记录
      const result = await tx.delete(rentals).where(eq(rentals.id, id));
      return (result.rowCount ?? 0) > 0;
    });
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

    // 使用事务确保状态一致性
    return await db.transaction(async (tx) => {
      // 更新租赁状态
      const [rental] = await tx
        .update(rentals)
        .set({
          status: "completed",
          endDate,
          totalRent: totalRent.toString(),
          updatedAt: new Date(),
        })
        .where(eq(rentals.id, rentalId))
        .returning();

      if (!rental) {
        throw new Error("租赁记录不存在");
      }

      // 更新所有租赁明细的结束日期
      await tx
        .update(rentalItems)
        .set({ endDate })
        .where(eq(rentalItems.rentalId, rentalId));

      // 获取该租赁的所有租赁明细
      const items = await tx
        .select()
        .from(rentalItems)
        .where(eq(rentalItems.rentalId, rentalId));

      // 更新所有相关车辆的状态为可用
      for (const item of items) {
        await tx
          .update(vehicles)
          .set({ status: "available", updatedAt: new Date() })
          .where(eq(vehicles.id, item.vehicleId));
      }

      // 更新所有相关司机的状态为可用
      for (const item of items) {
        await tx
          .update(drivers)
          .set({ status: "available", updatedAt: new Date() })
          .where(eq(drivers.id, item.driverId));
      }

      return rental;
    });
  }

  // 部分还车：归还选中的车辆
  async completeRentalItems(
    rentalId: string,
    itemIds: string[],
    endDate: Date,
    rentalType: string
  ): Promise<{ updatedRental: Rental | null; completedItems: RentalItem[] }> {
    const db = await getDb();

    return await db.transaction(async (tx) => {
      // 获取租赁信息
      const [rental] = await tx.select().from(rentals).where(eq(rentals.id, rentalId));
      if (!rental) {
        throw new Error("租赁记录不存在");
      }

      // 获取要归还的租赁明细
      const itemsToComplete = await tx
        .select()
        .from(rentalItems)
        .where(eq(rentalItems.rentalId, rentalId));

      const targetItems = itemsToComplete.filter((item) => itemIds.includes(item.id));
      if (targetItems.length === 0) {
        throw new Error("未找到要归还的车辆");
      }

      // 计算选中车辆的租金
      let totalRent = 0;
      for (const item of targetItems) {
        const [vehicle] = await tx.select().from(vehicles).where(eq(vehicles.id, item.vehicleId));
        if (!vehicle) {
          throw new Error("车辆不存在");
        }

        const dailyRent = parseFloat(vehicle.dailyRent);
        const monthlyRent = vehicle.monthlyRent ? parseFloat(vehicle.monthlyRent) : null;

        let rentAmount = 0;
        if (rentalType === "daily") {
          const startDate = new Date(rental.startDate);
          const end = new Date(endDate);
          const days = Math.ceil((end.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
          rentAmount = days * dailyRent;
        } else if (rentalType === "monthly" && monthlyRent) {
          rentAmount = monthlyRent;
        }

        totalRent += rentAmount;

        // 更新租赁明细状态和租金
        await tx
          .update(rentalItems)
          .set({
            status: "completed",
            endDate,
            rentAmount: rentAmount.toString(),
            updatedAt: new Date(),
          })
          .where(eq(rentalItems.id, item.id));

        // 更新车辆状态为可用
        await tx
          .update(vehicles)
          .set({ status: "available", updatedAt: new Date() })
          .where(eq(vehicles.id, item.vehicleId));

        // 更新司机状态为可用
        await tx
          .update(drivers)
          .set({ status: "available", updatedAt: new Date() })
          .where(eq(drivers.id, item.driverId));
      }

      // 检查是否所有车辆都已归还
      const allItems = await tx
        .select()
        .from(rentalItems)
        .where(eq(rentalItems.rentalId, rentalId));

      const activeItemsAfterUpdate = allItems.filter((item) => item.status === "active");
      const currentTotalRent = rental.totalRent ? parseFloat(rental.totalRent) : 0;

      if (activeItemsAfterUpdate.length === 0) {
        // 所有车辆已归还，更新租赁状态为completed
        await tx
          .update(rentals)
          .set({
            status: "completed",
            totalRent: (currentTotalRent + totalRent).toString(),
            endDate,
            updatedAt: new Date(),
          })
          .where(eq(rentals.id, rentalId));
      } else {
        // 还有车辆未归还，累加到总租金
        await tx
          .update(rentals)
          .set({
            totalRent: (currentTotalRent + totalRent).toString(),
            updatedAt: new Date(),
          })
          .where(eq(rentals.id, rentalId));
      }

      const [updatedRental] = await tx.select().from(rentals).where(eq(rentals.id, rentalId));

      // 重新查询已归还的租赁明细，获取最新状态
      const [completedItem] = await tx
        .select()
        .from(rentalItems)
        .where(eq(rentalItems.id, itemIds[0]));

      const completedItems = await Promise.all(
        itemIds.map(async (itemId) => {
          const [item] = await tx.select().from(rentalItems).where(eq(rentalItems.id, itemId));
          return item;
        })
      );

      return {
        updatedRental,
        completedItems,
      };
    });
  }

  // 数据一致性检查和修复
  async checkAndFixDataConsistency(): Promise<{
    vehiclesFixed: number;
    driversFixed: number;
    details: Array<{ type: string; id: string; name: string; action: string }>;
  }> {
    const db = await getDb();

    const vehiclesFixed: string[] = [];
    const driversFixed: string[] = [];
    const details: Array<{ type: string; id: string; name: string; action: string }> = [];

    // 检查活跃的租赁记录中使用的车辆
    const activeRentals = await db
      .select()
      .from(rentals)
      .where(eq(rentals.status, "active"));

    const rentedVehicleIds = new Set<string>();
    const rentedDriverIds = new Set<string>();

    for (const rental of activeRentals) {
      const items = await db
        .select()
        .from(rentalItems)
        .where(eq(rentalItems.rentalId, rental.id));

      for (const item of items) {
        rentedVehicleIds.add(item.vehicleId);
        rentedDriverIds.add(item.driverId);
      }
    }

    // 检查状态为 rented 但不在活跃租赁中的车辆
    const rentedVehicles = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.status, "rented"));

    for (const vehicle of rentedVehicles) {
      if (!rentedVehicleIds.has(vehicle.id)) {
        // 车辆状态错误，修复为 available
        await db
          .update(vehicles)
          .set({ status: "available", updatedAt: new Date() })
          .where(eq(vehicles.id, vehicle.id));
        vehiclesFixed.push(vehicle.id);
        details.push({
          type: "vehicle",
          id: vehicle.id,
          name: vehicle.vehicleName,
          action: "状态从 rented 修复为 available",
        });
      }
    }

    // 检查状态为 busy 但不在活跃租赁中的司机
    const busyDrivers = await db
      .select()
      .from(drivers)
      .where(eq(drivers.status, "busy"));

    for (const driver of busyDrivers) {
      if (!rentedDriverIds.has(driver.id)) {
        // 司机状态错误，修复为 available
        await db
          .update(drivers)
          .set({ status: "available", updatedAt: new Date() })
          .where(eq(drivers.id, driver.id));
        driversFixed.push(driver.id);
        details.push({
          type: "driver",
          id: driver.id,
          name: driver.name,
          action: "状态从 busy 修复为 available",
        });
      }
    }

    return {
      vehiclesFixed: vehiclesFixed.length,
      driversFixed: driversFixed.length,
      details,
    };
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
