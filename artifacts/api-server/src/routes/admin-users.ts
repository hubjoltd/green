import { Router } from "express";
import { db } from "@workspace/db";
import { adminUsersTable, rolesTable, adminUserAuditLogsTable, orderAuditLogsTable, ordersTable } from "@workspace/db/schema";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";
import crypto from "crypto";

const router = Router();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const newHash = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(newHash, "hex"));
}

async function logAudit(action: string, targetUsername: string, performedBy: string, details?: string) {
  await db.insert(adminUserAuditLogsTable).values({ action, targetUsername, performedBy, details: details ?? null }).catch(() => {});
}

router.post("/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: "Username and password required" });

    const [user] = await db.select().from(adminUsersTable).where(eq(adminUsersTable.username, username));
    if (!user || !user.active) return res.status(401).json({ error: "Incorrect username or password." });

    const valid = verifyPassword(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: "Incorrect username or password." });

    return res.json({ success: true, role: user.role, username: user.username, id: user.id });
  } catch (err) {
    return res.status(500).json({ error: "Login failed" });
  }
});

router.get("/admin/users", async (req, res) => {
  try {
    const users = await db.select({
      id: adminUsersTable.id,
      username: adminUsersTable.username,
      role: adminUsersTable.role,
      active: adminUsersTable.active,
      createdAt: adminUsersTable.createdAt,
    }).from(adminUsersTable).orderBy(adminUsersTable.id);
    return res.json(users);
  } catch {
    return res.status(500).json({ error: "Failed to fetch users" });
  }
});

router.get("/admin/users/audit", async (req, res) => {
  try {
    const logs = await db
      .select()
      .from(adminUserAuditLogsTable)
      .orderBy(desc(adminUserAuditLogsTable.createdAt))
      .limit(100);
    return res.json(logs.map((l) => ({
      id: l.id,
      action: l.action,
      targetUsername: l.targetUsername,
      performedBy: l.performedBy,
      details: l.details,
      createdAt: l.createdAt?.toISOString(),
    })));
  } catch {
    return res.status(500).json({ error: "Failed to fetch audit logs" });
  }
});

router.get("/admin/audit", async (req, res) => {
  try {
    const { from, to, source, action, user } = req.query as Record<string, string>;

    const fromDate = from ? new Date(from) : null;
    const toDate = to ? new Date(to + "T23:59:59") : null;

    // Fetch admin user audit logs
    const userLogs = await db
      .select()
      .from(adminUserAuditLogsTable)
      .orderBy(desc(adminUserAuditLogsTable.createdAt))
      .limit(500);

    // Fetch order audit logs (join with orders to get customer name)
    const orderLogs = await db
      .select({
        id: orderAuditLogsTable.id,
        orderId: orderAuditLogsTable.orderId,
        fromStatus: orderAuditLogsTable.fromStatus,
        toStatus: orderAuditLogsTable.toStatus,
        changedBy: orderAuditLogsTable.changedBy,
        note: orderAuditLogsTable.note,
        createdAt: orderAuditLogsTable.createdAt,
        customerName: ordersTable.customerName,
        customerPhone: ordersTable.customerPhone,
      })
      .from(orderAuditLogsTable)
      .leftJoin(ordersTable, eq(orderAuditLogsTable.orderId, ordersTable.id))
      .orderBy(desc(orderAuditLogsTable.createdAt))
      .limit(500);

    // Normalise into a unified list
    const combined: Array<{
      id: string;
      source: "user_mgmt" | "order";
      action: string;
      activity: string;
      performedBy: string;
      target: string;
      details: string | null;
      createdAt: string;
    }> = [];

    for (const l of userLogs) {
      combined.push({
        id: `u-${l.id}`,
        source: "user_mgmt",
        action: l.action,
        activity: `${l.action} user`,
        performedBy: l.performedBy,
        target: l.targetUsername,
        details: l.details,
        createdAt: l.createdAt?.toISOString() ?? new Date().toISOString(),
      });
    }

    for (const l of orderLogs) {
      const act = l.note === "Order placed" ? "order_placed" : "status_change";
      const activity = l.note === "Order placed"
        ? `Order #${l.orderId} placed`
        : `Order #${l.orderId}: ${l.fromStatus ?? "new"} → ${l.toStatus}`;
      combined.push({
        id: `o-${l.id}`,
        source: "order",
        action: act,
        activity,
        performedBy: l.changedBy ?? "customer",
        target: l.customerName ?? `Order #${l.orderId}`,
        details: l.note,
        createdAt: l.createdAt?.toISOString() ?? new Date().toISOString(),
      });
    }

    // Sort by date descending
    combined.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Apply filters
    let filtered = combined;
    if (fromDate) filtered = filtered.filter((e) => new Date(e.createdAt) >= fromDate);
    if (toDate) filtered = filtered.filter((e) => new Date(e.createdAt) <= toDate);
    if (source && source !== "all") filtered = filtered.filter((e) => e.source === source);
    if (action && action !== "all") filtered = filtered.filter((e) => e.action === action);
    if (user && user !== "all") filtered = filtered.filter((e) =>
      e.performedBy.toLowerCase().includes(user.toLowerCase()) ||
      e.target.toLowerCase().includes(user.toLowerCase())
    );

    return res.json(filtered.slice(0, 200));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to fetch audit logs" });
  }
});

router.post("/admin/users", async (req, res) => {
  try {
    const { username, password, role } = req.body;
    if (!username || !password || !role) return res.status(400).json({ error: "All fields required" });
    const validRole = await db.select().from(rolesTable).where(eq(rolesTable.name, role));
    if (validRole.length === 0) return res.status(400).json({ error: "Invalid role" });

    const passwordHash = hashPassword(password);
    const [user] = await db.insert(adminUsersTable).values({ username, passwordHash, role }).returning({
      id: adminUsersTable.id, username: adminUsersTable.username, role: adminUsersTable.role,
    });

    const performer = (req.headers["x-admin-user"] as string) || "system";
    await logAudit("create", username, performer, `Role: ${role}`);

    return res.status(201).json(user);
  } catch (err: any) {
    if (err?.code === "23505") return res.status(400).json({ error: "Username already exists" });
    return res.status(500).json({ error: "Failed to create user" });
  }
});

router.put("/admin/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { role, active, password } = req.body;
    const updates: Record<string, any> = {};
    if (role !== undefined) {
      const validRole = await db.select().from(rolesTable).where(eq(rolesTable.name, role));
      if (validRole.length === 0) return res.status(400).json({ error: "Invalid role" });
      updates.role = role;
    }
    if (active !== undefined) updates.active = active;
    if (password) updates.passwordHash = hashPassword(password);

    const [user] = await db.update(adminUsersTable).set(updates).where(eq(adminUsersTable.id, Number(id))).returning({
      id: adminUsersTable.id, username: adminUsersTable.username, role: adminUsersTable.role, active: adminUsersTable.active,
    });
    if (!user) return res.status(404).json({ error: "User not found" });

    const performer = (req.headers["x-admin-user"] as string) || "system";
    const changeParts: string[] = [];
    if (role !== undefined) changeParts.push(`role → ${role}`);
    if (active !== undefined) changeParts.push(active ? "activated" : "deactivated");
    if (password) changeParts.push("password changed");
    if (changeParts.length > 0) {
      await logAudit(active === false ? "deactivate" : "update", user.username, performer, changeParts.join(", "));
    }

    return res.json(user);
  } catch {
    return res.status(500).json({ error: "Failed to update user" });
  }
});

router.delete("/admin/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const [existing] = await db.select({ username: adminUsersTable.username }).from(adminUsersTable).where(eq(adminUsersTable.id, Number(id)));
    await db.delete(adminUsersTable).where(eq(adminUsersTable.id, Number(id)));

    const performer = (req.headers["x-admin-user"] as string) || "system";
    if (existing) await logAudit("delete", existing.username, performer);

    return res.json({ success: true });
  } catch {
    return res.status(500).json({ error: "Failed to delete user" });
  }
});

export default router;
