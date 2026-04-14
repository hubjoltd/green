import { pgTable, text, serial, numeric, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const offersTable = pgTable("offers", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  code: text("code"),
  offerType: text("offer_type").notNull().default("discount"),
  discountPercent: numeric("discount_percent", { precision: 5, scale: 2 }).notNull().default("0"),
  imageUrl: text("image_url"),
  productId: integer("product_id"),
  minQuantity: integer("min_quantity").default(1),
  giftProductId: integer("gift_product_id"),
  giftVariantSize: text("gift_variant_size"),
  giftQuantity: integer("gift_quantity").default(1),
  giftPrice: numeric("gift_price", { precision: 10, scale: 2 }),
  requiredVariantSize: text("required_variant_size"),
  active: boolean("active").notNull().default(true),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertOfferSchema = createInsertSchema(offersTable).omit({ id: true, createdAt: true });
export type InsertOffer = z.infer<typeof insertOfferSchema>;
export type Offer = typeof offersTable.$inferSelect;
