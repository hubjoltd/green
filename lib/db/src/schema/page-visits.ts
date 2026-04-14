import { pgTable, serial, varchar, text, timestamp } from "drizzle-orm/pg-core";

export const pageVisitsTable = pgTable("page_visits", {
  id: serial("id").primaryKey(),
  sessionId: varchar("session_id", { length: 64 }).notNull(),
  path: varchar("path", { length: 500 }).notNull(),
  referrer: varchar("referrer", { length: 1000 }),
  userAgent: text("user_agent"),
  ip: varchar("ip", { length: 64 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
