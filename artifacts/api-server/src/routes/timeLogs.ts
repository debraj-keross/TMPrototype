import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, timeLogsTable } from "@workspace/db";
import {
  CreateTimeLogBody,
  DeleteTimeLogParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/time-logs", async (req, res): Promise<void> => {
  const parsed = CreateTimeLogBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [timeLog] = await db.insert(timeLogsTable).values(parsed.data).returning();
  res.status(201).json({ ...timeLog, userName: null });
});

router.delete("/time-logs/:id", async (req, res): Promise<void> => {
  const params = DeleteTimeLogParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [timeLog] = await db.delete(timeLogsTable).where(eq(timeLogsTable.id, params.data.id)).returning();
  if (!timeLog) {
    res.status(404).json({ error: "Time log not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
