import { Router } from "express";
import { db } from "@workspace/db";
import { labReportsTable, insertLabReportSchema } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/lab-reports", async (req, res) => {
  try {
    const reports = await db.select().from(labReportsTable).orderBy(desc(labReportsTable.createdAt));
    res.json(reports);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch lab reports");
    res.status(500).json({ error: "Failed to fetch lab reports" });
  }
});

router.post("/lab-reports", async (req, res) => {
  try {
    const parsed = insertLabReportSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.issues });
    const [report] = await db.insert(labReportsTable).values(parsed.data).returning();
    res.status(201).json(report);
  } catch (err) {
    req.log.error({ err }, "Failed to create lab report");
    res.status(500).json({ error: "Failed to create lab report" });
  }
});

router.put("/lab-reports/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    const { title, description, fileUrl, labLogoUrl, testDate, issuedBy } = req.body;
    if (!title || !fileUrl) return res.status(400).json({ error: "Title and fileUrl are required" });
    const [updated] = await db
      .update(labReportsTable)
      .set({ title, description: description || null, fileUrl, labLogoUrl: labLogoUrl || null, testDate: testDate || null, issuedBy: issuedBy || null })
      .where(eq(labReportsTable.id, id))
      .returning();
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to update lab report");
    res.status(500).json({ error: "Failed to update lab report" });
  }
});

router.delete("/lab-reports/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });
    await db.delete(labReportsTable).where(eq(labReportsTable.id, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete lab report");
    res.status(500).json({ error: "Failed to delete lab report" });
  }
});

export default router;
