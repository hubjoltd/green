import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable, productsTable, orderAuditLogsTable, cartSessionsTable } from "@workspace/db";
import { eq, inArray, and, lt } from "drizzle-orm";
import {
  ListOrdersQueryParams,
  CreateOrderBody,
  GetOrderParams,
  UpdateOrderStatusParams,
  UpdateOrderStatusBody,
} from "@workspace/api-zod";
import { createShipment, getShippingRates, trackShipment } from "../services/fship";
import { broadcastEvent } from "../lib/events";
import { sendOrderStatusWhatsApp } from "../services/whatsapp";

const ABANDON_AFTER_MS = 30 * 60 * 1000; // 30 minutes

export async function markAbandonedOrders() {
  try {
    const cutoff = new Date(Date.now() - ABANDON_AFTER_MS);
    await db
      .update(ordersTable)
      .set({ status: "abandoned", updatedAt: new Date() })
      .where(and(eq(ordersTable.status, "pending_payment"), lt(ordersTable.createdAt, cutoff)));
  } catch (err) {
    console.error("[abandoned-job] Failed to mark abandoned orders:", err);
  }
}

export function startAbandonedOrdersJob() {
  markAbandonedOrders();
  setInterval(markAbandonedOrders, 5 * 60 * 1000);
}

const router = Router();

function formatOrder(order: typeof ordersTable.$inferSelect) {
  return {
    id: order.id,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    shippingAddress: order.shippingAddress,
    city: order.city,
    pincode: order.pincode,
    status: order.status,
    paymentMode: order.paymentMode ?? "cod",
    txnid: order.txnid ?? null,
    total: Number(order.total),
    items: order.items,
    awbCode: order.awbCode ?? null,
    shipmentId: order.shipmentId ?? null,
    createdAt: order.createdAt?.toISOString(),
    updatedAt: order.updatedAt?.toISOString(),
  };
}

router.get("/orders/abandoned", async (req, res) => {
  try {
    const allOrders = await db.select().from(ordersTable)
      .orderBy(ordersTable.createdAt).then(rows => rows.reverse());
    const abandoned = allOrders.filter((o) =>
      o.status === "pending_payment" || o.status === "abandoned" || o.status === "payment_failed"
    );
    const now = Date.now();
    res.json(abandoned.map((o) => ({
      ...formatOrder(o),
      minutesAgo: Math.floor((now - (o.createdAt?.getTime() ?? now)) / 60000),
    })));
  } catch (err) {
    req.log.error({ err }, "Error listing abandoned orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/orders", async (req, res) => {
  try {
    const query = ListOrdersQueryParams.safeParse(req.query);
    let orders = await db.select().from(ordersTable).orderBy(ordersTable.createdAt).then(rows => rows.reverse());

    if (query.success && query.data.status) {
      orders = orders.filter((o) => o.status === query.data.status);
    } else {
      orders = orders.filter((o) => o.status !== "pending_payment" && o.status !== "abandoned" && o.status !== "payment_failed");
    }

    res.json(orders.map(formatOrder));
  } catch (err) {
    req.log.error({ err }, "Error listing orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/orders", async (req, res) => {
  try {
    const body = CreateOrderBody.parse(req.body);

    const orderItems = await Promise.all(
      body.items.map(async (item) => {
        const [product] = await db
          .select()
          .from(productsTable)
          .where(eq(productsTable.id, item.productId));
        // Use client-provided price when set (covers variant prices + free gifts at ₹0)
        const itemPrice = typeof item.price === "number" && item.price >= 0
          ? item.price
          : (product ? Number(product.price) : 0);
        return {
          productId: item.productId,
          productName: product?.name ?? "Unknown",
          quantity: item.quantity,
          price: itemPrice,
          weight: item.weight,
        };
      }),
    );

    const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discountAmount = typeof req.body.discountAmount === "number" ? req.body.discountAmount : 0;
    const total = Math.max(0, subtotal - discountAmount);

    const paymentMode = (req.body.paymentMode === "online" ? "online" : "cod") as string;

    const txnid = typeof req.body.txnid === "string" ? req.body.txnid : undefined;
    const initialStatus = paymentMode === "online" ? "pending_payment" : "pending";

    const [order] = await db
      .insert(ordersTable)
      .values({
        customerName: body.customerName,
        customerEmail: body.customerEmail,
        customerPhone: body.customerPhone,
        shippingAddress: body.shippingAddress,
        city: body.city,
        pincode: body.pincode,
        status: initialStatus,
        paymentMode,
        txnid,
        total: String(total),
        items: orderItems,
      })
      .returning();

    const formatted = formatOrder(order);
    res.status(201).json(formatted);

    // Mark any active cart session for this phone as converted
    db.update(cartSessionsTable)
      .set({ status: "converted", updatedAt: new Date() })
      .where(and(eq(cartSessionsTable.phone, order.customerPhone), eq(cartSessionsTable.status, "active")))
      .catch(() => {});

    await db.insert(orderAuditLogsTable).values({
      orderId: order.id,
      fromStatus: null,
      toStatus: initialStatus,
      changedBy: "customer",
      note: paymentMode === "online" ? "Online order created — awaiting payment" : "Order placed",
    }).catch(() => {});

    broadcastEvent("new-order", {
      id: order.id,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      total: order.total,
      itemCount: orderItems.length,
      createdAt: order.createdAt,
    });

    const totalWeightKg = orderItems.reduce((s, i) => s + i.quantity * 0.5, 0);
    createShipment({
      orderId: order.id,
      customerName: body.customerName,
      customerPhone: body.customerPhone,
      shippingAddress: body.shippingAddress,
      city: body.city,
      pincode: body.pincode ?? "",
      weight: Math.max(0.5, totalWeightKg),
      cod: 0,
      total: Number(order.total),
      items: orderItems.map((i) => ({ productName: i.productName, quantity: i.quantity, unitPrice: Number((i as any).price) || 0 })),
    }).then((shipment) => {
      if (shipment?.awb_code) {
        db.update(ordersTable)
          .set({ awbCode: shipment.awb_code, shipmentId: shipment.shipment_id })
          .where(eq(ordersTable.id, order.id))
          .catch(() => {});
      }
    }).catch((e) => req.log.warn({ e }, "fship shipment creation failed (non-blocking)"));
  } catch (err) {
    req.log.error({ err }, "Error creating order");
    res.status(400).json({ error: "Bad request" });
  }
});

// Called by payment gateway callback to confirm payment
router.post("/orders/payment-confirm", async (req, res) => {
  try {
    const { txnid, status, recovery } = req.body as {
      txnid?: string;
      status?: string;
      recovery?: { firstname?: string; email?: string; phone?: string; amount?: string | number; productinfo?: string; address?: string; city?: string; zipcode?: string; state?: string };
    };
    if (!txnid) return res.status(400).json({ error: "txnid required" });

    let [order] = await db.select().from(ordersTable).where(eq(ordersTable.txnid, txnid));

    // Recovery path: payment succeeded but order was never pre-created (e.g. old cached JS ran)
    if (!order && status === "success" && recovery) {
      req.log.error({ txnid, recovery }, "PAYMENT RECOVERY: order not found by txnid — creating recovery record");
      const recoveryItem = [{
        productId: 0,
        productName: recovery.productinfo ?? "Unknown item",
        quantity: 1,
        price: Number(recovery.amount ?? 0),
        weight: "unknown",
      }];
      const [newOrder] = await db.insert(ordersTable).values({
        customerName: recovery.firstname ?? "Unknown",
        customerEmail: recovery.email ?? "unknown@milkcrop.in",
        customerPhone: recovery.phone ?? "0000000000",
        shippingAddress: recovery.address ?? "Not captured",
        city: recovery.city ?? "Unknown",
        pincode: recovery.zipcode ?? "000000",
        status: "pending",
        paymentMode: "online",
        txnid,
        total: String(Number(recovery.amount ?? 0)),
        items: recoveryItem,
      }).returning();
      order = newOrder;
      await db.insert(orderAuditLogsTable).values({
        orderId: order.id,
        fromStatus: null,
        toStatus: "pending",
        changedBy: "payment_gateway",
        note: `RECOVERY ORDER: Payment confirmed by Easebuzz but order was not pre-created. Txnid: ${txnid}. Admin review required.`,
      }).catch(() => {});
      broadcastEvent("new-order", {
        id: order.id,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        total: order.total,
        itemCount: 1,
        createdAt: order.createdAt,
      });
      return res.json({ recovered: true, orderId: order.id });
    }

    if (!order) return res.status(404).json({ error: "Order not found for txnid" });

    const newStatus = status === "success" ? "pending" : "payment_failed";
    const [updated] = await db
      .update(ordersTable)
      .set({ status: newStatus, updatedAt: new Date() })
      .where(eq(ordersTable.txnid, txnid))
      .returning();

    await db.insert(orderAuditLogsTable).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: newStatus,
      changedBy: "payment_gateway",
      note: `Easebuzz payment ${status}`,
    }).catch(() => {});

    if (newStatus === "pending") {
      broadcastEvent("new-order", {
        id: order.id,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        total: order.total,
        itemCount: (order.items as unknown[]).length,
        createdAt: order.createdAt,
      });
    }

    return res.json(formatOrder(updated));
  } catch (err) {
    req.log.error({ err }, "Error confirming payment");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/orders/:id/ship", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid order id" });
    const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
    if (!order) return res.status(404).json({ error: "Order not found" });

    const orderItems = order.items as Array<{ productId: number; productName: string; quantity: number; price: number; weight?: string }>;
    const totalWeightKg = orderItems.reduce((s, i) => s + i.quantity * 0.5, 0);

    const result = await createShipment({
      orderId: order.id,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      shippingAddress: order.shippingAddress,
      city: order.city ?? "",
      pincode: order.pincode ?? "",
      weight: Math.max(0.5, totalWeightKg),
      cod: 0,
      total: Number(order.total),
      items: orderItems.map((i) => ({ productName: i.productName, quantity: i.quantity, unitPrice: Number(i.price) || 0 })),
    });

    if (result?.awb_code) {
      await db.update(ordersTable)
        .set({ awbCode: result.awb_code, shipmentId: result.shipment_id })
        .where(eq(ordersTable.id, id))
        .catch(() => {});
    }

    res.json({ success: true, shipment: result });
  } catch (err) {
    req.log.error({ err }, "Error creating fship shipment");
    res.status(500).json({ error: "Failed to create shipment. Check if fship IP is whitelisted." });
  }
});

router.post("/orders/shipping-rates", async (req, res) => {
  try {
    const { pickupPincode = "500001", deliveryPincode, weightKg = 0.5, cod = false } = req.body as {
      pickupPincode?: string; deliveryPincode: string; weightKg?: number; cod?: boolean;
    };
    if (!deliveryPincode) return res.status(400).json({ error: "deliveryPincode required" });
    const rates = await getShippingRates({ pickupPincode, deliveryPincode, weightKg, cod });
    res.json({ rates: rates ?? null });
  } catch (err) {
    req.log.error({ err }, "Error checking shipping rates");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/orders/stats/summary", async (req, res) => {
  try {
    const orders = await db.select().from(ordersTable);

    const EXCLUDED = ["pending_payment", "abandoned", "payment_failed"];
    const realOrders = orders.filter((o) => !EXCLUDED.includes(o.status));
    const abandonedCount = orders.filter((o) => o.status === "pending_payment" || o.status === "abandoned").length;
    const stats = {
      totalOrders: realOrders.length,
      abandonedOrders: abandonedCount,
      pendingOrders: realOrders.filter((o) => o.status === "pending").length,
      confirmedOrders: realOrders.filter((o) => o.status === "confirmed").length,
      shippedOrders: realOrders.filter((o) => o.status === "shipped").length,
      deliveredOrders: realOrders.filter((o) => o.status === "delivered").length,
      cancelledOrders: realOrders.filter((o) => o.status === "cancelled").length,
      totalRevenue: realOrders
        .filter((o) => o.status !== "cancelled")
        .reduce((sum, o) => sum + Number(o.total), 0),
      recentOrders: orders
        .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
        .slice(0, 5)
        .map(formatOrder),
    };

    res.json(stats);
  } catch (err) {
    req.log.error({ err }, "Error getting order stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/orders/:id", async (req, res) => {
  try {
    const params = GetOrderParams.parse(req.params);
    const [order] = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.id, params.id));

    if (!order) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json(formatOrder(order));
  } catch (err) {
    req.log.error({ err }, "Error getting order");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/orders/:id/tracking", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid order id" });
    const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
    if (!order) return res.status(404).json({ error: "Order not found" });
    if (!order.awbCode) return res.status(200).json({ awbCode: null, tracking: null, message: "Shipment not yet assigned" });

    const tracking = await trackShipment(order.awbCode);
    res.json({ awbCode: order.awbCode, shipmentId: order.shipmentId, tracking });
  } catch (err) {
    req.log.error({ err }, "Error fetching tracking");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/orders/:id/status", async (req, res) => {
  try {
    const params = UpdateOrderStatusParams.parse(req.params);
    const body = UpdateOrderStatusBody.parse(req.body);

    const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.id));
    if (!existing) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const [order] = await db
      .update(ordersTable)
      .set({ status: body.status, updatedAt: new Date() })
      .where(eq(ordersTable.id, params.id))
      .returning();

    await db.insert(orderAuditLogsTable).values({
      orderId: params.id,
      fromStatus: existing.status,
      toStatus: body.status,
      changedBy: req.headers["x-admin-user"] as string || "admin",
      note: (req.body as any).note ?? null,
    });

    res.json(formatOrder(order));

    // Send WhatsApp notification to customer (non-blocking)
    sendOrderStatusWhatsApp({
      phone: order.customerPhone,
      customerName: order.customerName,
      orderId: order.id,
      status: body.status,
    }).catch((err) => req.log.error({ err }, "WhatsApp notification failed"));
  } catch (err) {
    req.log.error({ err }, "Error updating order status");
    res.status(400).json({ error: "Bad request" });
  }
});

router.get("/customers/:phone/orders", async (req, res) => {
  try {
    const phone = decodeURIComponent(req.params.phone);
    const orders = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.customerPhone, phone))
      .orderBy(ordersTable.createdAt)
      .then((rows) => rows.reverse());

    const ordersWithAudit = await Promise.all(
      orders.map(async (order) => {
        const logs = await db
          .select()
          .from(orderAuditLogsTable)
          .where(eq(orderAuditLogsTable.orderId, order.id))
          .orderBy(orderAuditLogsTable.createdAt);
        return {
          ...formatOrder(order),
          auditLogs: logs.map((l) => ({
            id: l.id,
            fromStatus: l.fromStatus,
            toStatus: l.toStatus,
            changedBy: l.changedBy,
            note: l.note,
            createdAt: l.createdAt?.toISOString(),
          })),
        };
      })
    );

    res.json(ordersWithAudit);
  } catch (err) {
    req.log.error({ err }, "Error fetching customer orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
