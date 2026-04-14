import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const PRODUCTS = [
  {
    name: "A2 Cow Ghee",
    description: "Pure A2 Cow Ghee made from the milk of our own farm-raised cows in Mothiganapur. Prepared in small batches using the traditional bilona method — slow, pure, and honest. Rich golden colour, authentic aroma, and full of natural nutrients. No preservatives, no additives. Just real ghee the way your grandmother made it.",
    price: "899.00",
    original_price: "1099.00",
    image_url: "https://images.unsplash.com/photo-1621939514649-280e2ee25f60?w=800&q=90",
    category: "ghee",
    stock: 100,
    featured: true,
    rating: "4.90",
    review_count: 284,
    weight_options: ["{250ml}", "{500ml}", "{1L}"],
  },
  {
    name: "A2 Buffalo Ghee",
    description: "Rich and aromatic A2 Buffalo Ghee made from buffalo milk sourced exclusively from our own farm in Mothiganapur. Buffalo milk is naturally richer in fat and nutrients, making this ghee denser, creamier, and more flavourful. Traditional bilona-churned in small batches. No artificial colours, no preservatives — 100% pure farm goodness.",
    price: "799.00",
    original_price: "999.00",
    image_url: "https://images.unsplash.com/photo-1589985270958-bf087b1977cd?w=800&q=90",
    category: "ghee",
    stock: 100,
    featured: true,
    rating: "4.80",
    review_count: 196,
    weight_options: ["{250ml}", "{500ml}", "{1L}"],
  },
];

async function seed() {
  console.log("Connecting to database...");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    console.log("Deleting all existing products...");
    await client.query("DELETE FROM products");
    console.log("All products deleted.");

    console.log("Inserting 2 products...");
    for (const p of PRODUCTS) {
      await client.query(
        `INSERT INTO products (name, description, price, original_price, image_url, category, stock, featured, rating, review_count, weight_options)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          p.name,
          p.description,
          p.price,
          p.original_price,
          p.image_url,
          p.category,
          p.stock,
          p.featured,
          p.rating,
          p.review_count,
          p.weight_options,
        ]
      );
      console.log(`  ✓ Inserted: ${p.name}`);
    }

    await client.query("COMMIT");
    console.log("Done! 2 products seeded successfully.");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Error seeding:", err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
