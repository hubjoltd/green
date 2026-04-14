import { Router } from "express";
import { db } from "@workspace/db";
import { reviewsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListReviewsQueryParams,
  CreateReviewBody,
} from "@workspace/api-zod";

const router = Router();

function formatReview(review: typeof reviewsTable.$inferSelect) {
  return {
    id: review.id,
    productId: review.productId,
    customerName: review.customerName,
    city: review.city,
    rating: review.rating,
    comment: review.comment,
    featured: review.featured,
    imageUrl: review.imageUrl,
    createdAt: review.createdAt?.toISOString(),
  };
}

router.get("/reviews", async (req, res) => {
  try {
    const query = ListReviewsQueryParams.safeParse(req.query);
    let reviews = await db.select().from(reviewsTable);

    if (query.success) {
      if (query.data.productId) {
        const pid = Number(query.data.productId);
        reviews = reviews.filter((r) => r.productId === pid);
      }
      if (query.data.featured !== undefined) {
        const featuredStr = String(query.data.featured);
        if (featuredStr === "true") {
          reviews = reviews.filter((r) => r.featured === true);
        } else if (featuredStr === "false") {
          reviews = reviews.filter((r) => r.featured === false);
        }
      }
    }

    res.json(reviews.map(formatReview));
  } catch (err) {
    req.log.error({ err }, "Error listing reviews");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/reviews", async (req, res) => {
  try {
    const body = CreateReviewBody.parse(req.body);
    const [review] = await db
      .insert(reviewsTable)
      .values({
        productId: body.productId,
        customerName: body.customerName,
        city: body.city,
        rating: body.rating,
        comment: body.comment,
        imageUrl: body.imageUrl,
        featured: false,
      })
      .returning();

    res.status(201).json(formatReview(review));
  } catch (err) {
    req.log.error({ err }, "Error creating review");
    res.status(400).json({ error: "Bad request" });
  }
});

router.patch("/reviews/:id/featured", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { featured } = req.body;
    if (typeof featured !== "boolean") {
      res.status(400).json({ error: "featured must be a boolean" });
      return;
    }
    const [review] = await db
      .update(reviewsTable)
      .set({ featured })
      .where(eq(reviewsTable.id, id))
      .returning();
    if (!review) {
      res.status(404).json({ error: "Review not found" });
      return;
    }
    res.json(formatReview(review));
  } catch (err) {
    req.log.error({ err }, "Error updating review featured status");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/reviews/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(reviewsTable).where(eq(reviewsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Error deleting review");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
