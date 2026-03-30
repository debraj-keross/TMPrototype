import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, sprintsTable } from "@workspace/db";
import {
  ListSprintsParams,
  CreateSprintParams,
  CreateSprintBody,
  UpdateSprintParams,
  UpdateSprintBody,
  DeleteSprintParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/epics/:epicId/sprints", async (req, res): Promise<void> => {
  const params = ListSprintsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const sprints = await db.select().from(sprintsTable).where(eq(sprintsTable.epicId, params.data.epicId)).orderBy(sprintsTable.createdAt);
  res.json(sprints);
});

router.post("/epics/:epicId/sprints", async (req, res): Promise<void> => {
  const params = CreateSprintParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateSprintBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [sprint] = await db.insert(sprintsTable).values({ ...parsed.data, epicId: params.data.epicId }).returning();
  res.status(201).json(sprint);
});

router.put("/sprints/:id", async (req, res): Promise<void> => {
  const params = UpdateSprintParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateSprintBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [sprint] = await db.update(sprintsTable).set(parsed.data).where(eq(sprintsTable.id, params.data.id)).returning();
  if (!sprint) {
    res.status(404).json({ error: "Sprint not found" });
    return;
  }
  res.json(sprint);
});

router.delete("/sprints/:id", async (req, res): Promise<void> => {
  const params = DeleteSprintParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [sprint] = await db.delete(sprintsTable).where(eq(sprintsTable.id, params.data.id)).returning();
  if (!sprint) {
    res.status(404).json({ error: "Sprint not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
