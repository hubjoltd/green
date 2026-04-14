import { Router } from "express";
import { db } from "@workspace/db";
import { settingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router = Router();

const ALLOWED_KEYS = [
  "easebuzz_merchant_key",
  "easebuzz_salt",
  "easebuzz_mode",
  "fship_api_key",
  "fship_base_url",
  "logo_url",
  "banner_url",
];

const PUBLIC_KEYS = ["logo_url", "banner_url"];

router.get("/settings/public", async (req, res) => {
  try {
    const rows = await db.select().from(settingsTable);
    const result: Record<string, string> = {};
    for (const row of rows) {
      if (PUBLIC_KEYS.includes(row.key)) result[row.key] = row.value;
    }
    return res.json(result);
  } catch {
    return res.status(500).json({ error: "Failed to fetch public settings" });
  }
});

router.get("/settings", async (req, res) => {
  try {
    const rows = await db.select().from(settingsTable);
    const result: Record<string, string> = {};
    for (const row of rows) result[row.key] = row.value;
    // Mask secrets for display
    const masked = { ...result };
    if (masked.easebuzz_merchant_key) masked.easebuzz_merchant_key = masked.easebuzz_merchant_key.replace(/./g, "•").slice(0, -4) + masked.easebuzz_merchant_key.slice(-4);
    if (masked.easebuzz_salt) masked.easebuzz_salt = masked.easebuzz_salt.replace(/./g, "•").slice(0, -4) + masked.easebuzz_salt.slice(-4);
    if (masked.fship_api_key) masked.fship_api_key = masked.fship_api_key.replace(/./g, "•").slice(0, -4) + masked.fship_api_key.slice(-4);
    res.json(masked);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch settings");
    res.status(500).json({ error: "Failed to fetch settings" });
  }
});

router.put("/settings", async (req, res) => {
  try {
    const updates: Record<string, string> = req.body;
    const results: Record<string, string> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (!ALLOWED_KEYS.includes(key)) continue;
      if (typeof value !== "string") continue;
      // Skip masked values (unchanged)
      if (value.includes("•")) continue;
      await db
        .insert(settingsTable)
        .values({ key, value })
        .onConflictDoUpdate({ target: settingsTable.key, set: { value, updatedAt: new Date() } });
      results[key] = value;
    }
    res.json({ success: true, updated: Object.keys(results) });
  } catch (err) {
    req.log.error({ err }, "Failed to update settings");
    res.status(500).json({ error: "Failed to update settings" });
  }
});

export async function getSetting(key: string): Promise<string> {
  try {
    const [row] = await db.select().from(settingsTable).where(eq(settingsTable.key, key));
    return row?.value ?? "";
  } catch {
    return "";
  }
}

export default router;
