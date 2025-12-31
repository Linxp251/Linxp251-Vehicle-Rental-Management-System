import { eq, and, SQL, like, sql } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import {
  drivers,
  insertDriverSchema,
  updateDriverSchema,
} from "./shared/schema";
import type { Driver, InsertDriver, UpdateDriver } from "./shared/schema";

export class DriverManager {
  async createDriver(data: InsertDriver): Promise<Driver> {
    const db = await getDb();
    const validated = insertDriverSchema.parse(data);
    const [driver] = await db.insert(drivers).values(validated).returning();
    return driver;
  }

  async getDrivers(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<Pick<Driver, "id" | "idCard" | "name" | "status">>;
    search?: string;
  } = {}): Promise<Driver[]> {
    const { skip = 0, limit = 100, filters = {}, search } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (filters.id !== undefined) {
      conditions.push(eq(drivers.id, filters.id));
    }
    if (filters.idCard !== undefined) {
      conditions.push(eq(drivers.idCard, filters.idCard));
    }
    if (filters.name !== undefined) {
      conditions.push(eq(drivers.name, filters.name));
    }
    if (filters.status !== undefined) {
      conditions.push(eq(drivers.status, filters.status));
    }

    if (search) {
      conditions.push(
        sql`(${drivers.name} ILIKE ${`%${search}%`} OR ${drivers.phone} ILIKE ${`%${search}%`})`
      );
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(drivers)
        .where(and(...conditions))
        .limit(limit)
        .offset(skip)
        .orderBy(drivers.createdAt);
    }

    return db
      .select()
      .from(drivers)
      .limit(limit)
      .offset(skip)
      .orderBy(drivers.createdAt);
  }

  async getDriverById(id: string): Promise<Driver | null> {
    const db = await getDb();
    const [driver] = await db.select().from(drivers).where(eq(drivers.id, id));
    return driver || null;
  }

  async getDriverByIdCard(idCard: string): Promise<Driver | null> {
    const db = await getDb();
    const [driver] = await db
      .select()
      .from(drivers)
      .where(eq(drivers.idCard, idCard));
    return driver || null;
  }

  async updateDriver(id: string, data: UpdateDriver): Promise<Driver | null> {
    const db = await getDb();
    const validated = updateDriverSchema.parse(data);
    const [driver] = await db
      .update(drivers)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(drivers.id, id))
      .returning();
    return driver || null;
  }

  async deleteDriver(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(drivers).where(eq(drivers.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getAvailableDrivers(): Promise<Driver[]> {
    const db = await getDb();
    return db
      .select()
      .from(drivers)
      .where(eq(drivers.status, "available"));
  }

  async getDriverOptions(): Promise<{ id: string; name: string; idCard: string }[]> {
    const db = await getDb();
    return db
      .select({
        id: drivers.id,
        name: drivers.name,
        idCard: drivers.idCard,
      })
      .from(drivers)
      .orderBy(drivers.name);
  }
}

export const driverManager = new DriverManager();
