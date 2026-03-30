import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, tasksTable, subtasksTable, usersTable, timeLogsTable } from "@workspace/db";
import {
  ListTasksParams,
  CreateTaskParams,
  CreateTaskBody,
  GetTaskParams,
  UpdateTaskParams,
  UpdateTaskBody,
  DeleteTaskParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/sprints/:sprintId/tasks", async (req, res): Promise<void> => {
  const params = ListTasksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const tasks = await db
    .select({
      id: tasksTable.id,
      sprintId: tasksTable.sprintId,
      title: tasksTable.title,
      description: tasksTable.description,
      type: tasksTable.type,
      status: tasksTable.status,
      priority: tasksTable.priority,
      ownerId: tasksTable.ownerId,
      ownerName: usersTable.name,
      estimatedHours: tasksTable.estimatedHours,
      startDate: tasksTable.startDate,
      endDate: tasksTable.endDate,
      plannedDuration: tasksTable.plannedDuration,
      actualHours: sql<number>`COALESCE((SELECT SUM(${timeLogsTable.hours}) FROM ${timeLogsTable} WHERE ${timeLogsTable.taskId} = ${tasksTable.id}), 0)`,
      createdAt: tasksTable.createdAt,
    })
    .from(tasksTable)
    .leftJoin(usersTable, eq(tasksTable.ownerId, usersTable.id))
    .where(eq(tasksTable.sprintId, params.data.sprintId))
    .orderBy(tasksTable.createdAt);
  res.json(tasks);
});

router.post("/sprints/:sprintId/tasks", async (req, res): Promise<void> => {
  const params = CreateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [task] = await db.insert(tasksTable).values({ ...parsed.data, sprintId: params.data.sprintId }).returning();
  res.status(201).json({ ...task, actualHours: 0, ownerName: null, subtasks: [] });
});

router.get("/tasks/:id", async (req, res): Promise<void> => {
  const params = GetTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .select({
      id: tasksTable.id,
      sprintId: tasksTable.sprintId,
      title: tasksTable.title,
      description: tasksTable.description,
      type: tasksTable.type,
      status: tasksTable.status,
      priority: tasksTable.priority,
      ownerId: tasksTable.ownerId,
      ownerName: usersTable.name,
      estimatedHours: tasksTable.estimatedHours,
      startDate: tasksTable.startDate,
      endDate: tasksTable.endDate,
      plannedDuration: tasksTable.plannedDuration,
      actualHours: sql<number>`COALESCE((SELECT SUM(tl.hours) FROM time_logs tl WHERE tl.task_id = ${tasksTable.id}), 0)`,
      createdAt: tasksTable.createdAt,
    })
    .from(tasksTable)
    .leftJoin(usersTable, eq(tasksTable.ownerId, usersTable.id))
    .where(eq(tasksTable.id, params.data.id));

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  const subtaskRows = await db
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
      actualHours: sql<number>`COALESCE((SELECT SUM(tl2.hours) FROM time_logs tl2 WHERE tl2.subtask_id = ${subtasksTable.id}), 0)`,
      createdAt: subtasksTable.createdAt,
    })
    .from(subtasksTable)
    .leftJoin(usersTable, eq(subtasksTable.ownerId, usersTable.id))
    .where(eq(subtasksTable.taskId, params.data.id))
    .orderBy(subtasksTable.createdAt);

  const timeLogs = await db
    .select({
      id: timeLogsTable.id,
      taskId: timeLogsTable.taskId,
      subtaskId: timeLogsTable.subtaskId,
      userId: timeLogsTable.userId,
      userName: usersTable.name,
      hours: timeLogsTable.hours,
      description: timeLogsTable.description,
      logDate: timeLogsTable.logDate,
      createdAt: timeLogsTable.createdAt,
    })
    .from(timeLogsTable)
    .leftJoin(usersTable, eq(timeLogsTable.userId, usersTable.id))
    .where(eq(timeLogsTable.taskId, params.data.id))
    .orderBy(timeLogsTable.createdAt);

  res.json({ ...task, subtasks: subtaskRows, timeLogs });
});

router.put("/tasks/:id", async (req, res): Promise<void> => {
  const params = UpdateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [task] = await db.update(tasksTable).set(parsed.data).where(eq(tasksTable.id, params.data.id)).returning();
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.json({ ...task, actualHours: 0, ownerName: null });
});

router.delete("/tasks/:id", async (req, res): Promise<void> => {
  const params = DeleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [task] = await db.delete(tasksTable).where(eq(tasksTable.id, params.data.id)).returning();
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
