import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, subtasksTable, usersTable, timeLogsTable } from "@workspace/db";
import {
  ListSubtasksParams,
  CreateSubtaskParams,
  CreateSubtaskBody,
  UpdateSubtaskParams,
  UpdateSubtaskBody,
  DeleteSubtaskParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/tasks/:taskId/subtasks", async (req, res): Promise<void> => {
  const params = ListSubtasksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const subtasks = await db
    .select({
      id: subtasksTable.id,
      taskId: subtasksTable.taskId,
      title: subtasksTable.title,
      type: subtasksTable.type,
      status: subtasksTable.status,
      priority: subtasksTable.priority,
      ownerId: subtasksTable.ownerId,
      ownerName: usersTable.name,
      estimatedHours: subtasksTable.estimatedHours,
      startDate: subtasksTable.startDate,
      endDate: subtasksTable.endDate,
      actualHours: sql<number>`COALESCE((SELECT SUM(${timeLogsTable.hours}) FROM ${timeLogsTable} WHERE ${timeLogsTable.subtaskId} = ${subtasksTable.id}), 0)`,
      createdAt: subtasksTable.createdAt,
    })
    .from(subtasksTable)
    .leftJoin(usersTable, eq(subtasksTable.ownerId, usersTable.id))
    .where(eq(subtasksTable.taskId, params.data.taskId))
    .orderBy(subtasksTable.createdAt);
  res.json(subtasks);
});

router.post("/tasks/:taskId/subtasks", async (req, res): Promise<void> => {
  const params = CreateSubtaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateSubtaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [subtask] = await db.insert(subtasksTable).values({ ...parsed.data, taskId: params.data.taskId }).returning();
  res.status(201).json({ ...subtask, actualHours: 0, ownerName: null });
});

router.put("/subtasks/:id", async (req, res): Promise<void> => {
  const params = UpdateSubtaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateSubtaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [subtask] = await db.update(subtasksTable).set(parsed.data).where(eq(subtasksTable.id, params.data.id)).returning();
  if (!subtask) {
    res.status(404).json({ error: "Subtask not found" });
    return;
  }
  res.json({ ...subtask, actualHours: 0, ownerName: null });
});

router.delete("/subtasks/:id", async (req, res): Promise<void> => {
  const params = DeleteSubtaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [subtask] = await db.delete(subtasksTable).where(eq(subtasksTable.id, params.data.id)).returning();
  if (!subtask) {
    res.status(404).json({ error: "Subtask not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
