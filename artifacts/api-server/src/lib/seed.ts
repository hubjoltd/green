import { db, productsTable } from "@workspace/db";
import { adminUsersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { logger } from "./logger";
import crypto from "crypto";

const CANONICAL_PRODUCTS = [
  {
    name: "A2 Cow Ghee",
    description:
      "Pure A2 Cow Ghee made from the milk of our own farm-raised cows in Mothiganapur. Prepared in small batches using the traditional bilona method — slow, pure, and honest. Rich golden colour, authentic aroma, and full of natural nutrients. No preservatives, no additives. Just real ghee the way your grandmother made it.",
    price: "899.00",
    originalPrice: "1099.00",
    imageUrl: "/a2-cow-ghee-1.webp",
    category: "ghee",
    stock: 100,
    featured: true,
    rating: "4.90",
    reviewCount: 284,
    weightOptions: ["250ml", "500ml", "1L"],
  },
  {
    name: "A2 Buffalo Ghee",
    description:
      "Rich and aromatic A2 Buffalo Ghee made from buffalo milk sourced exclusively from our own farm in Mothiganapur. Buffalo milk is naturally richer in fat and nutrients, making this ghee denser, creamier and more flavourful. Traditional bilona-churned in small batches. No artificial colours, no preservatives — 100% pure farm goodness.",
    price: "799.00",
    originalPrice: "999.00",
    imageUrl: "/a2-buffalo-ghee-product.jpg",
    category: "ghee",
    stock: 100,
    featured: true,
    rating: "4.80",
    reviewCount: 196,
    weightOptions: ["250ml", "500ml", "1L"],
  },
];

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export async function ensureSeeded() {
  try {
    const existing = await db.select().from(productsTable);

    const correctNames = new Set(CANONICAL_PRODUCTS.map((p) => p.name));
    const wrongProducts = existing.filter((p) => !correctNames.has(p.name));
    const missingNames = CANONICAL_PRODUCTS.filter(
      (p) => !existing.some((e) => e.name === p.name),
    );

    if (wrongProducts.length > 0) {
      logger.info(
        { count: wrongProducts.length },
        "Removing non-canonical products",
      );
      for (const p of wrongProducts) {
        await db.delete(productsTable).where(eq(productsTable.id, p.id));
      }
    }

    if (missingNames.length > 0) {
      logger.info(
        { count: missingNames.length },
        "Seeding missing canonical products",
      );
      await db.insert(productsTable).values(missingNames);
    }

    if (wrongProducts.length === 0 && missingNames.length === 0) {
      logger.info("Products already seeded correctly");
    }
  } catch (err) {
    logger.warn({ err }, "Failed to seed products (non-fatal)");
  }

  try {
    const adminUsers = await db.select().from(adminUsersTable);
    if (adminUsers.length === 0) {
      const passwordHash = hashPassword("ghee@2026");
      await db.insert(adminUsersTable).values({
        username: "milkcrop",
        passwordHash,
        role: "owner",
        active: true,
      });
      logger.info("Default admin user seeded (milkcrop / owner)");
    }
  } catch (err) {
    logger.warn({ err }, "Failed to seed admin user (non-fatal)");
  }
}
