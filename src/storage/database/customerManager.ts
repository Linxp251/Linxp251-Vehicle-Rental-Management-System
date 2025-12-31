import { eq, and, SQL, like, sql } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import {
  customers,
  insertCustomerSchema,
  updateCustomerSchema,
} from "./shared/schema";
import type { Customer, InsertCustomer, UpdateCustomer } from "./shared/schema";

export class CustomerManager {
  async createCustomer(data: InsertCustomer): Promise<Customer> {
    const db = await getDb();
    const validated = insertCustomerSchema.parse(data);
    const [customer] = await db.insert(customers).values(validated).returning();
    return customer;
  }

  async getCustomers(options: {
    skip?: number;
    limit?: number;
    filters?: Partial<Pick<Customer, "id" | "idCard" | "name">>;
    search?: string;
  } = {}): Promise<Customer[]> {
    const { skip = 0, limit = 100, filters = {}, search } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (filters.id !== undefined) {
      conditions.push(eq(customers.id, filters.id));
    }
    if (filters.idCard !== undefined) {
      conditions.push(eq(customers.idCard, filters.idCard));
    }
    if (filters.name !== undefined) {
      conditions.push(eq(customers.name, filters.name));
    }

    if (search) {
      conditions.push(
        sql`(${customers.name} ILIKE ${`%${search}%`} OR ${customers.phone} ILIKE ${`%${search}%`})`
      );
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(customers)
        .where(and(...conditions))
        .limit(limit)
        .offset(skip)
        .orderBy(customers.createdAt);
    }

    return db
      .select()
      .from(customers)
      .limit(limit)
      .offset(skip)
      .orderBy(customers.createdAt);
  }

  async getCustomerById(id: string): Promise<Customer | null> {
    const db = await getDb();
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, id));
    return customer || null;
  }

  async getCustomerByIdCard(idCard: string): Promise<Customer | null> {
    const db = await getDb();
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.idCard, idCard));
    return customer || null;
  }

  async updateCustomer(id: string, data: UpdateCustomer): Promise<Customer | null> {
    const db = await getDb();
    const validated = updateCustomerSchema.parse(data);
    const [customer] = await db
      .update(customers)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning();
    return customer || null;
  }

  async deleteCustomer(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(customers).where(eq(customers.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getCustomerOptions(): Promise<{ id: string; name: string; idCard: string }[]> {
    const db = await getDb();
    return db
      .select({
        id: customers.id,
        name: customers.name,
        idCard: customers.idCard,
      })
      .from(customers)
      .orderBy(customers.name);
  }
}

export const customerManager = new CustomerManager();
