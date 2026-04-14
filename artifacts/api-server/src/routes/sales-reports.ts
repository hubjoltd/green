import { Router } from "express";
import { db } from "@workspace/db";
import { ordersTable } from "@workspace/db/schema";
import { gte, lte, and, eq, sql } from "drizzle-orm";

const router = Router();

function getPeriodRange(period: string, date?: string): { from: Date; to: Date } {
  const now = new Date();
  const to = new Date(now);
  to.setHours(23, 59, 59, 999);

  if (date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    return { from: d, to: end };
  }

  switch (period) {
    case "today": {
      const from = new Date(now);
      from.setHours(0, 0, 0, 0);
      return { from, to };
    }
    case "week": {
      const from = new Date(now);
      from.setDate(now.getDate() - 6);
      from.setHours(0, 0, 0, 0);
      return { from, to };
    }
    case "month": {
      const from = new Date(now.getFullYear(), now.getMonth(), 1);
      return { from, to };
    }
    case "quarter": {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      const from = new Date(now.getFullYear(), qMonth, 1);
      return { from, to };
    }
    case "year": {
      const from = new Date(now.getFullYear(), 0, 1);
      return { from, to };
    }
    default: {
      const from = new Date(now.getFullYear(), now.getMonth(), 1);
      return { from, to };
    }
  }
}

function buildCsv(orders: any[]): string {
  return [
    ["Order ID", "Date", "Customer", "Phone", "Email", "City", "Pincode", "Status", "Payment", "Items", "Total"].join(","),
    ...orders.map(o => {
      const items = Array.isArray(o.items) ? o.items.map((i: any) => `${i.productName} x${i.quantity}`).join("; ") : "";
      return [
        o.id,
        o.createdAt ? new Date(o.createdAt).toISOString().split("T")[0] : "",
        `"${(o.customerName || "").replace(/"/g, '""')}"`,
        o.customerPhone,
        o.customerEmail,
        `"${(o.city || "").replace(/"/g, '""')}"`,
        o.pincode,
        o.status,
        o.paymentMode,
        `"${items.replace(/"/g, '""')}"`,
        o.total,
      ].join(",");
    }),
  ].join("\n");
}

router.get("/reports/sales", async (req, res) => {
  try {
    const period = (req.query.period as string) || "month";
    const date = req.query.date as string | undefined;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const download = req.query.download as string | undefined;

    const { from, to } = getPeriodRange(period, date);
    const whereClause = and(gte(ordersTable.createdAt, from), lte(ordersTable.createdAt, to));

    const allOrders = await db
      .select()
      .from(ordersTable)
      .where(whereClause)
      .orderBy(sql`${ordersTable.createdAt} DESC`);

    const totalRevenue = allOrders.reduce((sum, o) => sum + Number(o.total), 0);
    const totalOrders = allOrders.length;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const codOrders = allOrders.filter(o => o.paymentMode === "cod").length;
    const onlineOrders = allOrders.filter(o => o.paymentMode !== "cod").length;

    const statusCounts = allOrders.reduce((acc: Record<string, number>, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {});

    const trendMap = new Map<string, { date: string; revenue: number; orders: number }>();
    for (const order of allOrders) {
      const key = order.createdAt!.toISOString().split("T")[0];
      if (!trendMap.has(key)) trendMap.set(key, { date: key, revenue: 0, orders: 0 });
      const entry = trendMap.get(key)!;
      entry.revenue += Number(order.total);
      entry.orders += 1;
    }
    const trend = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    const monthlyMap = new Map<string, { month: string; revenue: number; orders: number }>();
    for (const order of allOrders) {
      const d = order.createdAt!;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!monthlyMap.has(key)) monthlyMap.set(key, { month: key, revenue: 0, orders: 0 });
      const entry = monthlyMap.get(key)!;
      entry.revenue += Number(order.total);
      entry.orders += 1;
    }
    const monthly = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));

    if (download === "csv") {
      const csv = buildCsv(allOrders);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="sales-${date || period}-${new Date().toISOString().split("T")[0]}.csv"`);
      return res.send("\ufeff" + csv);
    }

    if (download === "excel") {
      const csv = buildCsv(allOrders);
      res.setHeader("Content-Type", "application/vnd.ms-excel; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="sales-${date || period}-${new Date().toISOString().split("T")[0]}.xls"`);
      return res.send("\ufeff" + csv);
    }

    const offset = (page - 1) * limit;
    const paginated = allOrders.slice(offset, offset + limit);

    return res.json({
      summary: {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalOrders,
        avgOrderValue: Math.round(avgOrderValue * 100) / 100,
        codOrders,
        onlineOrders,
        statusCounts,
        period,
        from: from.toISOString(),
        to: to.toISOString(),
      },
      trend,
      monthly,
      orders: paginated,
      pagination: {
        page,
        limit,
        total: totalOrders,
        pages: Math.ceil(totalOrders / limit),
      },
    });
  } catch (err) {
    console.error("Sales report error:", err);
    return res.status(500).json({ error: "Failed to generate report" });
  }
});

router.get("/reports/yearly", async (req, res) => {
  try {
    const allOrders = await db.select().from(ordersTable).orderBy(sql`${ordersTable.createdAt} ASC`);

    const yearMap = new Map<string, { year: string; revenue: number; orders: number; codOrders: number; onlineOrders: number }>();
    for (const order of allOrders) {
      const year = String(order.createdAt!.getFullYear());
      if (!yearMap.has(year)) yearMap.set(year, { year, revenue: 0, orders: 0, codOrders: 0, onlineOrders: 0 });
      const entry = yearMap.get(year)!;
      entry.revenue += Number(order.total);
      entry.orders += 1;
      if (order.paymentMode === "cod") entry.codOrders += 1;
      else entry.onlineOrders += 1;
    }

    const yearly = Array.from(yearMap.values())
      .map((y) => ({ ...y, revenue: Math.round(y.revenue * 100) / 100, avgOrder: y.orders > 0 ? Math.round((y.revenue / y.orders) * 100) / 100 : 0 }))
      .sort((a, b) => a.year.localeCompare(b.year));

    const totalRevenue = yearly.reduce((s, y) => s + y.revenue, 0);
    const totalOrders = yearly.reduce((s, y) => s + y.orders, 0);

    return res.json({ yearly, summary: { totalRevenue: Math.round(totalRevenue * 100) / 100, totalOrders } });
  } catch (err) {
    console.error("Yearly report error:", err);
    return res.status(500).json({ error: "Failed to fetch yearly report" });
  }
});

router.get("/reports/top-customers", async (req, res) => {
  try {
    const period = (req.query.period as string) || "month";
    const topN = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const { from, to } = getPeriodRange(period);
    const whereClause = and(gte(ordersTable.createdAt, from), lte(ordersTable.createdAt, to));

    const orders = await db
      .select({ customerName: ordersTable.customerName, customerPhone: ordersTable.customerPhone, customerEmail: ordersTable.customerEmail, city: ordersTable.city, total: ordersTable.total, id: ordersTable.id })
      .from(ordersTable)
      .where(whereClause);

    const customerMap = new Map<string, { name: string; phone: string; email: string; city: string; totalSpend: number; orderCount: number; avgOrder: number }>();
    for (const o of orders) {
      const key = o.customerPhone;
      if (!customerMap.has(key)) {
        customerMap.set(key, { name: o.customerName, phone: o.customerPhone, email: o.customerEmail, city: o.city, totalSpend: 0, orderCount: 0, avgOrder: 0 });
      }
      const c = customerMap.get(key)!;
      c.totalSpend += Number(o.total);
      c.orderCount += 1;
    }
    const customers = Array.from(customerMap.values())
      .map(c => ({ ...c, totalSpend: Math.round(c.totalSpend * 100) / 100, avgOrder: Math.round((c.totalSpend / c.orderCount) * 100) / 100 }))
      .sort((a, b) => b.totalSpend - a.totalSpend)
      .slice(0, topN);

    return res.json({ customers, period });
  } catch (err) {
    console.error("Top customers error:", err);
    return res.status(500).json({ error: "Failed to fetch top customers" });
  }
});

export default router;
