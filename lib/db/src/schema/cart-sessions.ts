import { pgTable, text, serial, numeric, timestamp, jsonb } from "drizzle-orm/pg-core";

export const cartSessionsTable = pgTable("cart_sessions", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull(),
  customerName: text("customer_name"),
  cartItems: jsonb("cart_items"),
  cartTotal: numeric("cart_total", { precision: 10, scale: 2 }),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type CartSession = typeof cartSessionsTable.$inferSelect;
