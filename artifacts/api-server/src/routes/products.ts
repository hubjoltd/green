import { Router } from "express";
import { db } from "@workspace/db";
import { productsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import {
  ListProductsQueryParams,
  CreateProductBody,
  GetProductParams,
  UpdateProductParams,
  UpdateProductBody,
  DeleteProductParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/products", async (req, res) => {
  try {
    const query = ListProductsQueryParams.safeParse(req.query);
    let products = await db.select().from(productsTable);

    if (query.success) {
      if (query.data.category) {
        products = products.filter((p) => p.category === query.data.category);
      }
      if (query.data.featured !== undefined) {
        products = products.filter((p) => p.featured === query.data.featured);
      }
    }

    const result = products.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      price: Number(p.price),
      originalPrice: p.originalPrice ? Number(p.originalPrice) : undefined,
      imageUrl: p.imageUrl,
      category: p.category,
      stock: p.stock,
      featured: p.featured,
      rating: Number(p.rating),
      reviewCount: p.reviewCount,
      weightOptions: p.weightOptions,
      variants: p.variants,
      imageGallery: p.imageGallery,
      createdAt: p.createdAt?.toISOString(),
    }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Error listing products");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/products", async (req, res) => {
  try {
    const body = CreateProductBody.parse(req.body);
    const [product] = await db
      .insert(productsTable)
      .values({
        name: body.name,
        description: body.description,
        price: String(body.price),
        originalPrice: body.originalPrice ? String(body.originalPrice) : undefined,
        imageUrl: body.imageUrl,
        category: body.category,
        stock: body.stock,
        featured: body.featured ?? false,
        weightOptions: body.weightOptions,
        variants: body.variants as any ?? null,
        imageGallery: body.imageGallery,
      })
      .returning();

    res.status(201).json({
      ...product,
      price: Number(product.price),
      originalPrice: product.originalPrice ? Number(product.originalPrice) : undefined,
      rating: Number(product.rating),
      createdAt: product.createdAt?.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error creating product");
    res.status(400).json({ error: "Bad request" });
  }
});

router.get("/products/stats/summary", async (req, res) => {
  try {
    const products = await db.select().from(productsTable);
    const totalProducts = products.length;
    const featuredProducts = products.filter((p) => p.featured).length;
    const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
    const averagePrice =
      products.length > 0
        ? products.reduce((sum, p) => sum + Number(p.price), 0) / products.length
        : 0;

    const categoryCounts: Record<string, number> = {};
    products.forEach((p) => {
      categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
    });

    res.json({ totalProducts, featuredProducts, totalStock, averagePrice, categoryCounts });
  } catch (err) {
    req.log.error({ err }, "Error getting product stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/products/:id", async (req, res) => {
  try {
    const params = GetProductParams.parse(req.params);
    const [product] = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.id, params.id));

    if (!product) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json({
      ...product,
      price: Number(product.price),
      originalPrice: product.originalPrice ? Number(product.originalPrice) : undefined,
      rating: Number(product.rating),
      createdAt: product.createdAt?.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error getting product");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/products/:id", async (req, res) => {
  try {
    const params = UpdateProductParams.parse(req.params);
    const body = UpdateProductBody.parse(req.body);

    const [product] = await db
      .update(productsTable)
      .set({
        name: body.name,
        description: body.description,
        price: String(body.price),
        originalPrice: body.originalPrice ? String(body.originalPrice) : undefined,
        imageUrl: body.imageUrl,
        category: body.category,
        stock: body.stock,
        featured: body.featured ?? false,
        weightOptions: body.weightOptions,
        variants: body.variants as any ?? null,
        imageGallery: body.imageGallery,
      })
      .where(eq(productsTable.id, params.id))
      .returning();

    if (!product) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json({
      ...product,
      price: Number(product.price),
      originalPrice: product.originalPrice ? Number(product.originalPrice) : undefined,
      rating: Number(product.rating),
      createdAt: product.createdAt?.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error updating product");
    res.status(400).json({ error: "Bad request" });
  }
});

router.delete("/products/:id", async (req, res) => {
  try {
    const params = DeleteProductParams.parse(req.params);
    await db.delete(productsTable).where(eq(productsTable.id, params.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Error deleting product");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
