import { Router } from "express";
import { db } from "@workspace/db";
import { rolesTable, PERMISSION_KEYS, type PermissionKey } from "@workspace/db";
import { eq, ne } from "drizzle-orm";

const router = Router();

const SYSTEM_ROLES = [
  {
    name: "owner",
    label: "Owner",
    color: "bg-yellow-100 text-yellow-800",
    isSystem: true,
    permissions: Object.fromEntries(PERMISSION_KEYS.map((k) => [k, true])) as Record<PermissionKey, boolean>,
  },
  {
    name: "manager",
    label: "Manager",
    color: "bg-blue-100 text-blue-800",
    isSystem: true,
    permissions: {
      dashboard: true,
      orders_view: true,
      orders_update: true,
      products_view: true,
      products_edit: true,
      customers_view: true,
      lab_reports: true,
      offers: true,
      reviews: true,
      sales_reports: true,
      settings: true,
      admin_users: false,
      role_management: false,
    } as Record<PermissionKey, boolean>,
  },
  {
    name: "staff",
    label: "Staff",
    color: "bg-green-100 text-green-800",
    isSystem: true,
    permissions: {
      dashboard: true,
      orders_view: true,
      orders_update: true,
      products_view: false,
      products_edit: false,
      customers_view: false,
      lab_reports: false,
      offers: false,
      reviews: false,
      sales_reports: false,
      settings: false,
      admin_users: false,
      role_management: false,
    } as Record<PermissionKey, boolean>,
  },
];

async function seedSystemRoles() {
  for (const role of SYSTEM_ROLES) {
    const existing = await db.select().from(rolesTable).where(eq(rolesTable.name, role.name));
    if (existing.length === 0) {
      await db.insert(rolesTable).values(role);
    }
  }
}

seedSystemRoles().catch(console.error);

router.get("/admin/roles", async (req, res) => {
  try {
    const roles = await db.select().from(rolesTable).orderBy(rolesTable.id);
    return res.json(roles);
  } catch {
    return res.status(500).json({ error: "Failed to fetch roles" });
  }
});

router.post("/admin/roles", async (req, res) => {
  try {
    const { label, color, permissions } = req.body;
    if (!label) return res.status(400).json({ error: "Label is required" });

    const name = label.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
    if (!name) return res.status(400).json({ error: "Invalid label" });

    const existing = await db.select().from(rolesTable).where(eq(rolesTable.name, name));
    if (existing.length > 0) return res.status(400).json({ error: "A role with this name already exists" });

    const [role] = await db
      .insert(rolesTable)
      .values({ name, label, color: color || "bg-gray-100 text-gray-800", permissions: permissions || {}, isSystem: false })
      .returning();

    return res.status(201).json(role);
  } catch (err: any) {
    if (err?.code === "23505") return res.status(400).json({ error: "Role already exists" });
    return res.status(500).json({ error: "Failed to create role" });
  }
});

router.put("/admin/roles/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { label, color, permissions } = req.body;

    const [existing] = await db.select().from(rolesTable).where(eq(rolesTable.id, id));
    if (!existing) return res.status(404).json({ error: "Role not found" });

    const updates: Record<string, any> = {};
    if (label) updates.label = label;
    if (color) updates.color = color;
    if (permissions !== undefined) updates.permissions = permissions;

    const [role] = await db.update(rolesTable).set(updates).where(eq(rolesTable.id, id)).returning();
    return res.json(role);
  } catch {
    return res.status(500).json({ error: "Failed to update role" });
  }
});

router.delete("/admin/roles/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await db.select().from(rolesTable).where(eq(rolesTable.id, id));
    if (!existing) return res.status(404).json({ error: "Role not found" });
    if (existing.isSystem) return res.status(400).json({ error: "Cannot delete system roles" });

    await db.delete(rolesTable).where(eq(rolesTable.id, id));
    return res.json({ success: true });
  } catch {
    return res.status(500).json({ error: "Failed to delete role" });
  }
});

export default router;
