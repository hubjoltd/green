import { pgTable, serial, text, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";

export const PERMISSION_KEYS = [
  "dashboard",
  "orders_view",
  "orders_update",
  "products_view",
  "products_edit",
  "customers_view",
  "lab_reports",
  "offers",
  "reviews",
  "sales_reports",
  "settings",
  "admin_users",
  "role_management",
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export const rolesTable = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  label: text("label").notNull(),
  color: text("color").notNull().default("bg-gray-100 text-gray-800"),
  permissions: jsonb("permissions").notNull().$type<Partial<Record<PermissionKey, boolean>>>(),
  isSystem: boolean("is_system").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Role = typeof rolesTable.$inferSelect;
