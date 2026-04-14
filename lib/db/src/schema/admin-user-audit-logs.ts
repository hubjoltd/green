import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const adminUserAuditLogsTable = pgTable("admin_user_audit_logs", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  targetUsername: text("target_username").notNull(),
  performedBy: text("performed_by").notNull().default("system"),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type AdminUserAuditLog = typeof adminUserAuditLogsTable.$inferSelect;
