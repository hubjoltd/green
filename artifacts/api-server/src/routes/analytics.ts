import { Router } from "express";
import { db } from "@workspace/db";
import { pageVisitsTable, ordersTable, cartSessionsTable } from "@workspace/db";
import { sql, gte, desc, eq, and, ne } from "drizzle-orm";

const router = Router();

/* ── Public: record a page visit ─────────────────────────────────────────── */
router.post("/analytics/visit", async (req, res) => {
  try {
    const { sessionId, path, referrer, userAgent } = req.body as {
      sessionId: string;
      path: string;
      referrer?: string;
      userAgent?: string;
    };

    if (!sessionId || !path) {
      return res.status(400).json({ error: "sessionId and path required" });
    }

    const ip =
      (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
      req.socket.remoteAddress ||
      null;

    await db.insert(pageVisitsTable).values({
      sessionId,
      path: path.slice(0, 500),
      referrer: referrer?.slice(0, 1000) || null,
      userAgent: userAgent?.slice(0, 500) || null,
      ip,
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error("[analytics/visit]", err);
    return res.status(500).json({ error: "Failed to record visit" });
  }
});

/* ── Admin: get analytics summary ─────────────────────────────────────────── */
router.get("/admin/analytics", async (_req, res) => {
  try {
    const now = new Date();
    const d1 = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
    const d7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // ── Total visits ──
    const [visits1d] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(pageVisitsTable)
      .where(gte(pageVisitsTable.createdAt, d1));

    const [visits7d] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(pageVisitsTable)
      .where(gte(pageVisitsTable.createdAt, d7));

    const [visits30d] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(pageVisitsTable)
      .where(gte(pageVisitsTable.createdAt, d30));

    // ── Unique sessions (visitors) ──
    const [unique7d] = await db
      .select({ count: sql<number>`count(distinct session_id)::int` })
      .from(pageVisitsTable)
      .where(gte(pageVisitsTable.createdAt, d7));

    const [unique30d] = await db
      .select({ count: sql<number>`count(distinct session_id)::int` })
      .from(pageVisitsTable)
      .where(gte(pageVisitsTable.createdAt, d30));

    // ── Visits per day for last 30 days ──
    const visitsByDay = await db
      .select({
        date: sql<string>`to_char(created_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`,
        visits: sql<number>`count(*)::int`,
        unique: sql<number>`count(distinct session_id)::int`,
      })
      .from(pageVisitsTable)
      .where(gte(pageVisitsTable.createdAt, d30))
      .groupBy(sql`to_char(created_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`)
      .orderBy(sql`to_char(created_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`);

    // ── Top pages (7d) ──
    const topPages = await db
      .select({
        path: pageVisitsTable.path,
        visits: sql<number>`count(*)::int`,
      })
      .from(pageVisitsTable)
      .where(gte(pageVisitsTable.createdAt, d7))
      .groupBy(pageVisitsTable.path)
      .orderBy(desc(sql`count(*)`))
      .limit(10);

    // ── Abandoned carts (orders stuck in pending_payment or status=abandoned) ──
    const abandonedOrders = await db
      .select({
        id: ordersTable.id,
        customerName: ordersTable.customerName,
        customerPhone: ordersTable.customerPhone,
        total: ordersTable.total,
        status: ordersTable.status,
        createdAt: ordersTable.createdAt,
      })
      .from(ordersTable)
      .where(eq(ordersTable.status, "abandoned"))
      .orderBy(desc(ordersTable.createdAt))
      .limit(50);

    const [totalAbandoned] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(ordersTable)
      .where(eq(ordersTable.status, "abandoned"));

    const [abandonedValue] = await db
      .select({ total: sql<number>`coalesce(sum(total), 0)::numeric` })
      .from(ordersTable)
      .where(eq(ordersTable.status, "abandoned"));

    // ── Orders placed 7d / 30d for conversion rate ──
    const [orders7d] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(ordersTable)
      .where(
        and(
          gte(ordersTable.createdAt, d7),
          sql`status not in ('abandoned','pending_payment','cancelled')`
        )
      );

    const [orders30d] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(ordersTable)
      .where(
        and(
          gte(ordersTable.createdAt, d30),
          sql`status not in ('abandoned','pending_payment','cancelled')`
        )
      );

    // ── Cart sessions (people who sent OTP but didn't complete order) ──
    const cartSessions = await db
      .select()
      .from(cartSessionsTable)
      .orderBy(desc(cartSessionsTable.updatedAt));

    return res.json({
      visits: {
        today: visits1d.count,
        week: visits7d.count,
        month: visits30d.count,
      },
      uniqueVisitors: {
        week: unique7d.count,
        month: unique30d.count,
      },
      visitsByDay,
      topPages,
      abandonedCarts: {
        count: totalAbandoned.count,
        value: Number(abandonedValue.total),
        orders: abandonedOrders.map((o) => ({
          ...o,
          total: Number(o.total),
        })),
      },
      cartSessions: cartSessions.map((s) => ({
        id: s.id,
        phone: s.phone,
        customerName: s.customerName,
        cartTotal: s.cartTotal ? Number(s.cartTotal) : null,
        cartItems: s.cartItems,
        status: s.status,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      })),
      orders: {
        week: orders7d.count,
        month: orders30d.count,
      },
      conversionRate: {
        week: unique7d.count > 0 ? ((orders7d.count / unique7d.count) * 100).toFixed(1) : "0.0",
        month: unique30d.count > 0 ? ((orders30d.count / unique30d.count) * 100).toFixed(1) : "0.0",
      },
    });
  } catch (err) {
    console.error("[admin/analytics]", err);
    return res.status(500).json({ error: "Failed to load analytics" });
  }
});

export default router;
