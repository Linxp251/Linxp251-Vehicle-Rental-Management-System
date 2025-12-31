import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  timestamp,
  boolean,
  integer,
  decimal,
  index,
} from "drizzle-orm/pg-core";
import { createSchemaFactory } from "drizzle-zod";
import { z } from "zod";

// ============================================
// 车辆表
// ============================================
export const vehicles = pgTable(
  "vehicles",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    vehicleType: varchar("vehicle_type", { length: 50 }).notNull(), // 车辆类型
    vehicleName: varchar("vehicle_name", { length: 100 }).notNull(), // 车辆名称
    purchaseDate: timestamp("purchase_date", { withTimezone: true }).notNull(), // 购买时间
    status: varchar("status", { length: 20 }).notNull().default("available"), // 车辆状况：available, rented, maintenance
    dailyRent: decimal("daily_rent", { precision: 10, scale: 2 }).notNull(), // 日租金
    monthlyRent: decimal("monthly_rent", { precision: 10, scale: 2 }), // 月租金（包月）
    description: text("description"), // 描述
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    statusIdx: index("vehicles_status_idx").on(table.status),
  })
);

// ============================================
// 客户表
// ============================================
export const customers = pgTable(
  "customers",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    idCard: varchar("id_card", { length: 18 }).notNull().unique(), // 身份证号
    name: varchar("name", { length: 50 }).notNull(), // 姓名
    age: integer("age"), // 年龄
    address: varchar("address", { length: 200 }), // 地址
    phone: varchar("phone", { length: 20 }).notNull(), // 电话
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    idCardIdx: index("customers_id_card_idx").on(table.idCard),
  })
);

// ============================================
// 司机表
// ============================================
export const drivers = pgTable(
  "drivers",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    idCard: varchar("id_card", { length: 18 }).notNull().unique(), // 身份证号
    name: varchar("name", { length: 50 }).notNull(), // 姓名
    age: integer("age"), // 年龄
    address: varchar("address", { length: 200 }), // 地址
    phone: varchar("phone", { length: 20 }).notNull(), // 电话
    licenseNumber: varchar("license_number", { length: 50 }).notNull(), // 驾驶证号
    status: varchar("status", { length: 20 }).notNull().default("available"), // 司机状态：available, busy, off_duty
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    statusIdx: index("drivers_status_idx").on(table.status),
  })
);

// ============================================
// 租赁记录表
// ============================================
export const rentals = pgTable(
  "rentals",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    customerId: varchar("customer_id", { length: 36 }).notNull(), // 客户ID
    rentalType: varchar("rental_type", { length: 20 }).notNull(), // 租赁模式：daily, monthly
    startDate: timestamp("start_date", { withTimezone: true }).notNull(), // 租期开始
    endDate: timestamp("end_date", { withTimezone: true }), // 租期结束（还车时填写）
    deposit: decimal("deposit", { precision: 10, scale: 2 }).notNull(), // 押金
    totalRent: decimal("total_rent", { precision: 10, scale: 2 }), // 总租金（还车时计算）
    status: varchar("status", { length: 20 }).notNull().default("active"), // 状态：active, completed, cancelled
    notes: text("notes"), // 备注
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    customerIdIdx: index("rentals_customer_id_idx").on(table.customerId),
    statusIdx: index("rentals_status_idx").on(table.status),
  })
);

// ============================================
// 租赁明细表
// ============================================
export const rentalItems = pgTable(
  "rental_items",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    rentalId: varchar("rental_id", { length: 36 }).notNull(), // 租赁记录ID
    vehicleId: varchar("vehicle_id", { length: 36 }).notNull(), // 车辆ID
    driverId: varchar("driver_id", { length: 36 }).notNull(), // 司机ID
    startDate: timestamp("start_date", { withTimezone: true }).notNull(), // 开始日期
    endDate: timestamp("end_date", { withTimezone: true }), // 结束日期
    rentAmount: decimal("rent_amount", { precision: 10, scale: 2 }), // 租金金额
    status: varchar("status", { length: 20 }).notNull().default("active"), // 状态：active, completed
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    rentalIdIdx: index("rental_items_rental_id_idx").on(table.rentalId),
    vehicleIdIdx: index("rental_items_vehicle_id_idx").on(table.vehicleId),
    driverIdIdx: index("rental_items_driver_id_idx").on(table.driverId),
    statusIdx: index("rental_items_status_idx").on(table.status),
  })
);

// ============================================
// 使用 createSchemaFactory 配置 date coercion
// ============================================
const { createInsertSchema: createCoercedInsertSchema } = createSchemaFactory({
  coerce: { date: true, number: true },
});

// ============================================
// Vehicle Schemas
// ============================================
export const insertVehicleSchema = createCoercedInsertSchema(vehicles)
  .pick({
    vehicleType: true,
    vehicleName: true,
    purchaseDate: true,
    status: true,
    description: true,
  })
  .extend({
    dailyRent: z.union([z.string(), z.number()]).transform(val => 
      typeof val === 'number' ? val.toString() : val
    ),
    monthlyRent: z.union([z.string(), z.number()]).optional().nullable().transform(val => 
      val === null || val === undefined ? null : (typeof val === 'number' ? val.toString() : val)
    ),
  });

export const updateVehicleSchema = createCoercedInsertSchema(vehicles)
  .pick({
    vehicleType: true,
    vehicleName: true,
    purchaseDate: true,
    status: true,
    description: true,
  })
  .partial()
  .extend({
    dailyRent: z.union([z.string(), z.number()]).optional().transform(val => 
      val === undefined ? undefined : (typeof val === 'number' ? val.toString() : val)
    ),
    monthlyRent: z.union([z.string(), z.number()]).optional().nullable().transform(val => 
      val === undefined ? undefined : (val === null ? null : (typeof val === 'number' ? val.toString() : val))
    ),
  });

export type Vehicle = typeof vehicles.$inferSelect;
export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type UpdateVehicle = z.infer<typeof updateVehicleSchema>;

// ============================================
// Customer Schemas
// ============================================
export const insertCustomerSchema = createCoercedInsertSchema(customers).pick({
  idCard: true,
  name: true,
  age: true,
  address: true,
  phone: true,
});

export const updateCustomerSchema = createCoercedInsertSchema(customers)
  .pick({
    name: true,
    age: true,
    address: true,
    phone: true,
  })
  .partial();

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type UpdateCustomer = z.infer<typeof updateCustomerSchema>;

// ============================================
// Driver Schemas
// ============================================
export const insertDriverSchema = createCoercedInsertSchema(drivers).pick({
  idCard: true,
  name: true,
  age: true,
  address: true,
  phone: true,
  licenseNumber: true,
  status: true,
});

export const updateDriverSchema = createCoercedInsertSchema(drivers)
  .pick({
    name: true,
    age: true,
    address: true,
    phone: true,
    licenseNumber: true,
    status: true,
  })
  .partial();

export type Driver = typeof drivers.$inferSelect;
export type InsertDriver = z.infer<typeof insertDriverSchema>;
export type UpdateDriver = z.infer<typeof updateDriverSchema>;

// ============================================
// Rental Schemas
// ============================================
export const insertRentalSchema = createCoercedInsertSchema(rentals)
  .omit({
    deposit: true,
    totalRent: true,
  })
  .extend({
    deposit: z.string().or(z.number()).transform(val =>
      typeof val === 'number' ? val.toFixed(2) : val
    ),
    totalRent: z.string().or(z.number()).nullable().optional().transform(val =>
      val === null || val === undefined ? null : (typeof val === 'number' ? val.toFixed(2) : val)
    ),
  });

export const updateRentalSchema = createCoercedInsertSchema(rentals)
  .omit({
    deposit: true,
    totalRent: true,
  })
  .partial()
  .extend({
    deposit: z.string().or(z.number()).optional().transform(val =>
      val === undefined ? undefined : (typeof val === 'number' ? val.toFixed(2) : val)
    ),
    totalRent: z.string().or(z.number()).nullable().optional().transform(val =>
      val === undefined ? undefined : (val === null ? null : (typeof val === 'number' ? val.toFixed(2) : val))
    ),
  });

export type Rental = typeof rentals.$inferSelect;
export type InsertRental = z.infer<typeof insertRentalSchema>;
export type UpdateRental = z.infer<typeof updateRentalSchema>;

// ============================================
// RentalItem Schemas
// ============================================
export const insertRentalItemSchema = z.object({
  rentalId: z.string(),
  vehicleId: z.string(),
  driverId: z.string(),
  startDate: z.date(),
  endDate: z.date().nullable().optional(),
  status: z.string().optional().default("active"),
});

export const updateRentalItemSchema = z.object({
  startDate: z.date().optional(),
  endDate: z.date().nullable().optional(),
  rentAmount: z.union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform(val => val === undefined ? undefined : (val === null ? null : (typeof val === 'number' ? val.toString() : val))),
  status: z.string().optional(),
  updatedAt: z.date().optional(),
}).partial();

export type RentalItem = typeof rentalItems.$inferSelect;
export type InsertRentalItem = z.infer<typeof insertRentalItemSchema>;
export type UpdateRentalItem = z.infer<typeof updateRentalItemSchema>;
