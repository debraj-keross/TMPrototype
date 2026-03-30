import { Router, type IRouter } from "express";
import { eq, sql, isNull, and } from "drizzle-orm";
import { db, tasksTable, usersTable, timeLogsTable, epicsTable, sprintsTable } from "@workspace/db";
import {
  ListTasksParams,
  ListBacklogTasksParams,
  CreateBacklogTaskParams,
  CreateTaskParams,
  CreateTaskBody,
  CreateBacklogTaskBody,
  GetTaskParams,
  UpdateTaskParams,
  UpdateTaskBody,
  DeleteTaskParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const taskSelectFields = {
  id: tasksTable.id,
  projectId: tasksTable.projectId,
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
};

router.get("/tasks", async (_req, res): Promise<void> => {
  const tasks = await db
    .select(taskSelectFields)
    .from(tasksTable)
    .leftJoin(usersTable, eq(tasksTable.ownerId, usersTable.id))
    .where(and(isNull(tasksTable.projectId), isNull(tasksTable.sprintId)))
    .orderBy(tasksTable.createdAt);
  res.json(tasks);
});

router.post("/tasks", async (req, res): Promise<void> => {
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [task] = await db.insert(tasksTable).values({ ...parsed.data, projectId: null, sprintId: null }).returning();
  res.status(201).json({ ...task, actualHours: 0, ownerName: null });
});

router.get("/projects/:projectId/backlog", async (req, res): Promise<void> => {
  const params = ListBacklogTasksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const tasks = await db
    .select(taskSelectFields)
    .from(tasksTable)
    .leftJoin(usersTable, eq(tasksTable.ownerId, usersTable.id))
    .where(and(eq(tasksTable.projectId, params.data.projectId), isNull(tasksTable.sprintId)))
    .orderBy(tasksTable.createdAt);
  res.json(tasks);
});

router.post("/projects/:projectId/backlog", async (req, res): Promise<void> => {
  const params = CreateBacklogTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateBacklogTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [task] = await db.insert(tasksTable).values({ ...parsed.data, projectId: params.data.projectId, sprintId: null }).returning();
  res.status(201).json({ ...task, actualHours: 0, ownerName: null });
});

router.get("/sprints/:sprintId/tasks", async (req, res): Promise<void> => {
  const params = ListTasksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const tasks = await db
    .select(taskSelectFields)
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
  const [sprint] = await db.select({ epicId: sprintsTable.epicId }).from(sprintsTable).where(eq(sprintsTable.id, params.data.sprintId));
  let projectId: number | null = null;
  if (sprint) {
    const [epic] = await db.select({ projectId: epicsTable.projectId }).from(epicsTable).where(eq(epicsTable.id, sprint.epicId));
    if (epic) projectId = epic.projectId;
  }
  const [task] = await db.insert(tasksTable).values({ ...parsed.data, sprintId: params.data.sprintId, projectId }).returning();
  res.status(201).json({ ...task, actualHours: 0, ownerName: null });
});

router.get("/tasks/:id", async (req, res): Promise<void> => {
  const params = GetTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .select(taskSelectFields)
    .from(tasksTable)
    .leftJoin(usersTable, eq(tasksTable.ownerId, usersTable.id))
    .where(eq(tasksTable.id, params.data.id));

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  const timeLogs = await db
    .select({
      id: timeLogsTable.id,
      taskId: timeLogsTable.taskId,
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

  res.json({ ...task, timeLogs });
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
