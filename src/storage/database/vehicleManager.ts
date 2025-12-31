import { eq, and, SQL, like, sql } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import {
  vehicles,
  insertVehicleSchema,
  updateVehicleSchema,
} from "./shared/schema";
import type { Vehicle, InsertVehicle, UpdateVehicle } from "./shared/schema";

export class VehicleManager {
  async createVehicle(data: InsertVehicle): Promise<Vehicle> {
    const db = await getDb();
    const validated = insertVehicleSchema.parse(data);
    const [vehicle] = await db.insert(vehicles).values(validated).returning();
    return vehicle;
  }

  async getVehicles(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<Pick<Vehicle, "id" | "status" | "vehicleType">>;
    search?: string;
  } = {}): Promise<Vehicle[]> {
    const { skip = 0, limit = 100, filters = {}, search } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (filters.id !== undefined) {
      conditions.push(eq(vehicles.id, filters.id));
    }
    if (filters.status !== undefined) {
      conditions.push(eq(vehicles.status, filters.status));
    }
    if (filters.vehicleType !== undefined) {
      conditions.push(eq(vehicles.vehicleType, filters.vehicleType));
    }

    if (search) {
      conditions.push(
        sql`(${vehicles.vehicleName} ILIKE ${`%${search}%`} OR ${vehicles.description} ILIKE ${`%${search}%`})`
      );
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(vehicles)
        .where(and(...conditions))
        .limit(limit)
        .offset(skip)
        .orderBy(vehicles.createdAt);
    }

    return db
      .select()
      .from(vehicles)
      .limit(limit)
      .offset(skip)
      .orderBy(vehicles.createdAt);
  }

  async getVehicleById(id: string): Promise<Vehicle | null> {
    const db = await getDb();
    const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, id));
    return vehicle || null;
  }

  async updateVehicle(id: string, data: UpdateVehicle): Promise<Vehicle | null> {
    const db = await getDb();
    const validated = updateVehicleSchema.parse(data);
    const [vehicle] = await db
      .update(vehicles)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(vehicles.id, id))
      .returning();
    return vehicle || null;
  }

  async deleteVehicle(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(vehicles).where(eq(vehicles.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getAvailableVehicles(): Promise<Vehicle[]> {
    const db = await getDb();
    return db
      .select()
      .from(vehicles)
      .where(eq(vehicles.status, "available"));
  }

  async getVehicleOptions(): Promise<{ id: string; name: string; type: string }[]> {
    const db = await getDb();
    return db
      .select({
        id: vehicles.id,
        name: vehicles.vehicleName,
        type: vehicles.vehicleType,
      })
      .from(vehicles)
      .orderBy(vehicles.vehicleName);
  }
}

export const vehicleManager = new VehicleManager();
