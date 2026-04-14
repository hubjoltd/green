import { Router } from "express";
import { randomUUID } from "crypto";
import { addSSEClient } from "../lib/events";

const router = Router();

router.get("/admin/events", (req, res) => {
  const id = randomUUID();
  const cleanup = addSSEClient(id, res);

  const keepAlive = setInterval(() => {
    try {
      res.write(": ping\n\n");
    } catch {
      clearInterval(keepAlive);
    }
  }, 25000);

  req.on("close", () => {
    cleanup();
    clearInterval(keepAlive);
  });
});

export default router;
