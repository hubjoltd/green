import { Router } from "express";
import { db } from "@workspace/db";
import { offersTable, productsTable } from "@workspace/db";
import { eq, ilike } from "drizzle-orm";
import {
  ListOffersQueryParams,
  CreateOfferBody,
  UpdateOfferParams,
  UpdateOfferBody,
  DeleteOfferParams,
} from "@workspace/api-zod";

const router = Router();

function formatOffer(offer: typeof offersTable.$inferSelect) {
  return {
    id: offer.id,
    title: offer.title,
    description: offer.description,
    code: offer.code,
    offerType: offer.offerType ?? "discount",
    discountPercent: Number(offer.discountPercent),
    imageUrl: offer.imageUrl,
    productId: offer.productId,
    minQuantity: offer.minQuantity ?? 1,
    giftProductId: offer.giftProductId ?? null,
    giftVariantSize: offer.giftVariantSize ?? null,
    giftQuantity: offer.giftQuantity ?? 1,
    giftPrice: offer.giftPrice ? Number(offer.giftPrice) : null,
    active: offer.active,
    expiresAt: offer.expiresAt?.toISOString(),
    createdAt: offer.createdAt?.toISOString(),
  };
}

router.get("/offers", async (req, res) => {
  try {
    const query = ListOffersQueryParams.safeParse(req.query);
    let offers = await db.select().from(offersTable);

    if (query.success && query.data.active !== undefined) {
      const activeStr = String(query.data.active);
      if (activeStr === "true") {
        offers = offers.filter((o) => o.active === true);
      } else if (activeStr === "false") {
        offers = offers.filter((o) => o.active === false);
      }
    }

    res.json(offers.map(formatOffer));
  } catch (err) {
    req.log.error({ err }, "Error listing offers");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Auto-apply gifts: returns ALL active gift offers (auto-applied when cart meets conditions)
router.get("/offers/auto-gift", async (_req, res) => {
  try {
    const allOffers = await db.select().from(offersTable);
    const autoOffers = allOffers.filter(
      (o) =>
        o.active &&
        o.offerType === "gift" &&
        (!o.expiresAt || new Date(o.expiresAt) >= new Date())
    );

    if (autoOffers.length === 0) return res.json({ found: false, offers: [] });

    // Fetch unique gift products once
    const uniqueGiftProductIds = [...new Set(autoOffers.map((o) => o.giftProductId).filter(Boolean))] as number[];
    const giftProducts: Record<number, { name: string; imageUrl: string | null }> = {};
    for (const gpId of uniqueGiftProductIds) {
      const [gp] = await db.select().from(productsTable).where(eq(productsTable.id, gpId));
      if (gp) giftProducts[gpId] = { name: gp.name, imageUrl: (gp as any).imageUrl ?? null };
    }

    const offers = autoOffers.map((offer) => ({
      offerId: offer.id,
      title: offer.title,
      productId: offer.productId ?? null,
      minQuantity: offer.minQuantity ?? 1,
      requiredVariantSize: offer.requiredVariantSize ?? null,
      giftProductId: offer.giftProductId ?? null,
      giftProductName: offer.giftProductId ? (giftProducts[offer.giftProductId]?.name ?? null) : null,
      giftProductImageUrl: offer.giftProductId ? (giftProducts[offer.giftProductId]?.imageUrl ?? null) : null,
      giftVariantSize: offer.giftVariantSize ?? null,
      giftQuantity: offer.giftQuantity ?? 1,
    }));

    return res.json({ found: true, offers });
  } catch (err) {
    console.error("[offers/auto-gift]", err);
    return res.status(500).json({ found: false, offers: [] });
  }
});

// Apply coupon code — validate and return discount info
router.post("/offers/apply-coupon", async (req, res) => {
  try {
    const { code, items } = req.body as {
      code: string;
      items: { productId: number; quantity: number; price: number }[];
    };

    if (!code || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ valid: false, error: "Invalid request" });
    }

    const upperCode = code.trim().toUpperCase();

    const allOffers = await db.select().from(offersTable);
    const offer = allOffers.find(
      (o) =>
        o.code &&
        o.code.toUpperCase() === upperCode &&
        o.active &&
        (!o.expiresAt || new Date(o.expiresAt) >= new Date())
    );

    if (!offer) {
      return res.status(200).json({ valid: false, error: "Invalid or expired coupon code" });
    }

    const offerType = offer.offerType ?? "discount";
    let discountAmount = 0;
    const lineDiscounts: { productId: number; discount: number; freeQty?: number }[] = [];

    if (offerType === "bogo") {
      // Buy One Get One Free: for every 2 units of trigger product, 1 is free
      for (const item of items) {
        const applies = !offer.productId || offer.productId === item.productId;
        if (applies && item.quantity >= 2) {
          const freeQty = Math.floor(item.quantity / 2);
          const lineDiscount = Math.round(freeQty * item.price * 100) / 100;
          discountAmount += lineDiscount;
          lineDiscounts.push({ productId: item.productId, discount: lineDiscount, freeQty });
        }
      }
    } else if (offerType === "gift") {
      // Gift with Purchase: buy minQuantity of productId → get giftQuantity of giftProductId added free
      // No price deduction — gift product is simply added to the order at no extra charge
      const minQty = offer.minQuantity ?? 1;
      const triggerItem = items.find((i) => offer.productId && i.productId === offer.productId);
      const qualifies = triggerItem ? triggerItem.quantity >= minQty : !offer.productId;
      if (qualifies) {
        discountAmount = 0;
        if (offer.giftProductId) {
          lineDiscounts.push({ productId: offer.giftProductId, discount: 0, freeQty: offer.giftQuantity ?? 1 });
        }
      }
    } else {
      // Standard percentage discount
      const discountPct = Number(offer.discountPercent) / 100;
      for (const item of items) {
        const applies = !offer.productId || offer.productId === item.productId;
        if (applies) {
          const lineTotal = item.price * item.quantity;
          const lineDiscount = Math.round(lineTotal * discountPct * 100) / 100;
          discountAmount += lineDiscount;
          lineDiscounts.push({ productId: item.productId, discount: lineDiscount });
        }
      }
    }

    // Get product name if restricted
    let productName: string | null = null;
    if (offer.productId) {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, offer.productId));
      productName = product?.name ?? null;
    }

    // Get gift product name and image if applicable
    let giftProductName: string | null = null;
    let giftProductImageUrl: string | null = null;
    if (offerType === "gift" && offer.giftProductId) {
      const [gp] = await db.select().from(productsTable).where(eq(productsTable.id, offer.giftProductId));
      giftProductName = gp?.name ?? null;
      giftProductImageUrl = (gp as any)?.imageUrl ?? null;
    }

    return res.json({
      valid: true,
      offerId: offer.id,
      title: offer.title,
      offerType,
      discountPercent: Number(offer.discountPercent),
      discountAmount: Math.round(discountAmount * 100) / 100,
      productId: offer.productId ?? null,
      productName,
      giftProductId: offer.giftProductId ?? null,
      giftProductName,
      giftProductImageUrl,
      giftVariantSize: offer.giftVariantSize ?? null,
      giftQuantity: offer.giftQuantity ?? 1,
      minQuantity: offer.minQuantity ?? 1,
      lineDiscounts,
    });
  } catch (err) {
    req.log.error({ err }, "Error applying coupon");
    res.status(500).json({ valid: false, error: "Server error" });
  }
});

router.post("/offers", async (req, res) => {
  try {
    const body = CreateOfferBody.parse(req.body);
    const code = (req.body.code as string | undefined)?.trim().toUpperCase() || null;
    const offerType = (req.body.offerType as string | undefined) ?? "discount";
    const b = req.body as Record<string, unknown>;
    const [offer] = await db
      .insert(offersTable)
      .values({
        title: body.title,
        description: body.description,
        code,
        offerType,
        discountPercent: String(offerType === "bogo" || offerType === "gift" ? 0 : body.discountPercent),
        imageUrl: body.imageUrl,
        productId: body.productId,
        minQuantity: typeof b.minQuantity === "number" ? b.minQuantity : 1,
        giftProductId: typeof b.giftProductId === "number" ? b.giftProductId : null,
        giftVariantSize: typeof b.giftVariantSize === "string" ? b.giftVariantSize : null,
        giftQuantity: typeof b.giftQuantity === "number" ? b.giftQuantity : 1,
        giftPrice: typeof b.giftPrice === "number" ? String(b.giftPrice) : null,
        active: body.active ?? true,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
      })
      .returning();

    res.status(201).json(formatOffer(offer));
  } catch (err) {
    req.log.error({ err }, "Error creating offer");
    res.status(400).json({ error: "Bad request" });
  }
});

router.put("/offers/:id", async (req, res) => {
  try {
    const params = UpdateOfferParams.parse(req.params);
    const body = UpdateOfferBody.parse(req.body);
    const code = (req.body.code as string | undefined)?.trim().toUpperCase() || null;

    const offerType = (req.body.offerType as string | undefined) ?? "discount";
    const b = req.body as Record<string, unknown>;
    const [offer] = await db
      .update(offersTable)
      .set({
        title: body.title,
        description: body.description,
        code,
        offerType,
        discountPercent: String(offerType === "bogo" || offerType === "gift" ? 0 : body.discountPercent),
        imageUrl: body.imageUrl,
        productId: body.productId,
        minQuantity: typeof b.minQuantity === "number" ? b.minQuantity : 1,
        giftProductId: typeof b.giftProductId === "number" ? b.giftProductId : null,
        giftVariantSize: typeof b.giftVariantSize === "string" ? b.giftVariantSize : null,
        giftQuantity: typeof b.giftQuantity === "number" ? b.giftQuantity : 1,
        giftPrice: typeof b.giftPrice === "number" ? String(b.giftPrice) : null,
        active: body.active ?? true,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
      })
      .where(eq(offersTable.id, params.id))
      .returning();

    if (!offer) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json(formatOffer(offer));
  } catch (err) {
    req.log.error({ err }, "Error updating offer");
    res.status(400).json({ error: "Bad request" });
  }
});

router.delete("/offers/:id", async (req, res) => {
  try {
    const params = DeleteOfferParams.parse(req.params);
    await db.delete(offersTable).where(eq(offersTable.id, params.id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Error deleting offer");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
