import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, epicsTable } from "@workspace/db";
import {
  ListEpicsParams,
  CreateEpicParams,
  CreateEpicBody,
  UpdateEpicParams,
  UpdateEpicBody,
  DeleteEpicParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects/:projectId/epics", async (req, res): Promise<void> => {
  const params = ListEpicsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const epics = await db.select().from(epicsTable).where(eq(epicsTable.projectId, params.data.projectId)).orderBy(epicsTable.createdAt);
  res.json(epics);
});

router.post("/projects/:projectId/epics", async (req, res): Promise<void> => {
  const params = CreateEpicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateEpicBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [epic] = await db.insert(epicsTable).values({ ...parsed.data, projectId: params.data.projectId }).returning();
  res.status(201).json(epic);
});

router.put("/epics/:id", async (req, res): Promise<void> => {
  const params = UpdateEpicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateEpicBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [epic] = await db.update(epicsTable).set(parsed.data).where(eq(epicsTable.id, params.data.id)).returning();
  if (!epic) {
    res.status(404).json({ error: "Epic not found" });
    return;
  }
  res.json(epic);
});

router.delete("/epics/:id", async (req, res): Promise<void> => {
  const params = DeleteEpicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [epic] = await db.delete(epicsTable).where(eq(epicsTable.id, params.data.id)).returning();
  if (!epic) {
    res.status(404).json({ error: "Epic not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
