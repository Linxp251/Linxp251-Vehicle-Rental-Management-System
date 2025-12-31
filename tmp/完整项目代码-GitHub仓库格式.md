# 车辆租续管理系统 - 完整代码

## 项目说明

这是一个基于 Next.js 16 开发的车辆租赁管理系统，支持部分还车功能。

## 技术栈

- Next.js 16 (App Router)
- React 19
- TypeScript 5
- Tailwind CSS 4
- PostgreSQL + Drizzle ORM
- pnpm

## 快速开始

```bash
# 1. 创建项目目录
mkdir vehicle-rental-management
cd vehicle-rental-management

# 2. 初始化 package.json（见下方）
# 3. 安装依赖
pnpm install

# 4. 创建所有目录和文件（见下方）
# 5. 启动开发服务器
pnpm dev

# 访问 http://localhost:5000
```

---

## 文件结构及内容

### 1. 根目录配置文件

#### package.json
```json
{
  "name": "vehicle-rental-management",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev -p 5000",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@types/pg": "^8.16.0",
    "coze-coding-dev-sdk": "0.5.0",
    "drizzle-kit": "^0.31.8",
    "drizzle-orm": "^0.45.1",
    "drizzle-zod": "^0.8.3",
    "next": "16.0.10",
    "pg": "^8.16.3",
    "react": "19.2.1",
    "react-dom": "19.2.1",
    "zod": "^4.2.1"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.0.10",
    "tailwindcss": "^4",
    "ts-node": "^10.9.2",
    "typescript": "^5"
  }
}
```

#### tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
```

#### next.config.ts
```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;
```

#### postcss.config.mjs
```javascript
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

#### .gitignore
```
node_modules
dist
.DS_Store
*.swp
.git/*
__pycache__/
*.pyc
.venv/*
*.o
*.a
/vendor
*.egg-info/
/.env
.env

# JS/TS bundlers & build outputs
.next
.nuxt
.turbo
.vercel
.parcel-cache
.cache
coverage
storybook-static

# Package manager artifacts
pnpm-lock.yaml
package-lock.json
yarn.lock
.pnp*
.npm

# Editor / IDE
.vscode/
.idea/
*.iml

# Logs
output.log
*.log
*.log.*
logs/
```

### 2. 数据库层 (src/storage/database/)

#### src/storage/database/index.ts
```typescript
export { vehicleManager } from "./vehicleManager";
export { customerManager } from "./customerManager";
export { driverManager } from "./driverManager";
export { rentalManager, type RentalWithDetails } from "./rentalManager";
export * from "./shared/schema";
```

#### src/storage/database/shared/schema.ts
```typescript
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

// 车辆表
export const vehicles = pgTable(
  "vehicles",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    vehicleType: varchar("vehicle_type", { length: 50 }).notNull(),
    vehicleName: varchar("vehicle_name", { length: 100 }).notNull(),
    purchaseDate: timestamp("purchase_date", { withTimezone: true }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("available"),
    dailyRent: decimal("daily_rent", { precision: 10, scale: 2 }).notNull(),
    monthlyRent: decimal("monthly_rent", { precision: 10, scale: 2 }),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    statusIdx: index("vehicles_status_idx").on(table.status),
  })
);

// 客户表
export const customers = pgTable(
  "customers",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    idCard: varchar("id_card", { length: 18 }).notNull().unique(),
    name: varchar("name", { length: 50 }).notNull(),
    age: integer("age"),
    address: varchar("address", { length: 200 }),
    phone: varchar("phone", { length: 20 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    idCardIdx: index("customers_id_card_idx").on(table.idCard),
  })
);

// 司机表
export const drivers = pgTable(
  "drivers",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    idCard: varchar("id_card", { length: 18 }).notNull().unique(),
    name: varchar("name", { length: 50 }).notNull(),
    age: integer("age"),
    address: varchar("address", { length: 200 }),
    phone: varchar("phone", { length: 20 }).notNull(),
    licenseNumber: varchar("license_number", { length: 50 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("available"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => ({
    statusIdx: index("drivers_status_idx").on(table.status),
  })
);

// 租赁记录表
export const rentals = pgTable(
  "rentals",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    customerId: varchar("customer_id", { length: 36 }).notNull(),
    rentalType: varchar("rental_type", { length: 20 }).notNull(),
    startDate: timestamp("start_date", { withTimezone: true }).notNull(),
    endDate: timestamp("end_date", { withTimezone: true }),
    deposit: decimal("deposit", { precision: 10, scale: 2 }).notNull(),
    totalRent: decimal("total_rent", { precision: 10, scale: 2 }),
    status: varchar("status", { length: 20 }).notNull().default("active"),
    notes: text("notes"),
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

// 租赁明细表
export const rentalItems = pgTable(
  "rental_items",
  {
    id: varchar("id", { length: 36 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    rentalId: varchar("rental_id", { length: 36 }).notNull(),
    vehicleId: varchar("vehicle_id", { length: 36 }).notNull(),
    driverId: varchar("driver_id", { length: 36 }).notNull(),
    startDate: timestamp("start_date", { withTimezone: true }).notNull(),
    endDate: timestamp("end_date", { withTimezone: true }),
    rentAmount: decimal("rent_amount", { precision: 10, scale: 2 }),
    status: varchar("status", { length: 20 }).notNull().default("active"),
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

// Schema validation using drizzle-zod
const { createInsertSchema: createCoercedInsertSchema } = createSchemaFactory({
  coerce: { date: true, number: true },
});

// Vehicle Schemas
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

// Customer Schemas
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

// Driver Schemas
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

// Rental Schemas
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

// RentalItem Schemas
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
```

由于内容太长，我需要分成多个文档。文档已开始创建，让我继续添加剩余的文件内容...
