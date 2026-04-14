import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { ordersTable } from "./orders";

export const orderAuditLogsTable = pgTable("order_audit_logs", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => ordersTable.id, { onDelete: "cascade" }),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  changedBy: text("changed_by").default("admin"),
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type OrderAuditLog = typeof orderAuditLogsTable.$inferSelect;
