import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, projectsTable, epicsTable, sprintsTable, tasksTable, subtasksTable, usersTable, timeLogsTable } from "@workspace/db";
import {
  CreateProjectBody,
  UpdateProjectBody,
  GetProjectParams,
  UpdateProjectParams,
  DeleteProjectParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects", async (_req, res): Promise<void> => {
  const projects = await db.select().from(projectsTable).orderBy(projectsTable.createdAt);
  res.json(projects);
});

router.post("/projects", async (req, res): Promise<void> => {
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [project] = await db.insert(projectsTable).values(parsed.data).returning();
  res.status(201).json(project);
});

router.get("/projects/:id", async (req, res): Promise<void> => {
  const params = GetProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, params.data.id));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const epics = await db
    .select({
      id: epicsTable.id,
      projectId: epicsTable.projectId,
      name: epicsTable.name,
      description: epicsTable.description,
      ownerId: epicsTable.ownerId,
      ownerName: usersTable.name,
      createdAt: epicsTable.createdAt,
    })
    .from(epicsTable)
    .leftJoin(usersTable, eq(epicsTable.ownerId, usersTable.id))
    .where(eq(epicsTable.projectId, params.data.id))
    .orderBy(epicsTable.createdAt);

  const epicsWithSprints = await Promise.all(
    epics.map(async (epic) => {
      const sprints = await db.select().from(sprintsTable).where(eq(sprintsTable.epicId, epic.id)).orderBy(sprintsTable.createdAt);

      const sprintsWithTasks = await Promise.all(
        sprints.map(async (sprint) => {
          const tasks = await db
            .select({
              id: tasksTable.id,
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
            })
            .from(tasksTable)
            .leftJoin(usersTable, eq(tasksTable.ownerId, usersTable.id))
            .where(eq(tasksTable.sprintId, sprint.id))
            .orderBy(tasksTable.createdAt);

          const tasksWithSubtasks = await Promise.all(
            tasks.map(async (task) => {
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
                .where(eq(subtasksTable.taskId, task.id))
                .orderBy(subtasksTable.createdAt);
              return { ...task, subtasks };
            })
          );

          return { ...sprint, tasks: tasksWithSubtasks };
        })
      );

      return { ...epic, sprints: sprintsWithTasks };
    })
  );

  let totalTasks = 0;
  let completedTasks = 0;
  let inProgressTasks = 0;
  let todoTasks = 0;
  let estimatedHours = 0;
  let actualHours = 0;

  epicsWithSprints.forEach((e) =>
    e.sprints.forEach((s) =>
      s.tasks.forEach((t) => {
        totalTasks++;
        if (t.status === "done") completedTasks++;
        else if (t.status === "in_progress") inProgressTasks++;
        else todoTasks++;
        estimatedHours += t.estimatedHours;
        actualHours += Number(t.actualHours);
      })
    )
  );

  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  res.json({
    ...project,
    epics: epicsWithSprints,
    stats: {
      totalTasks,
      completedTasks,
      inProgressTasks,
      todoTasks,
      estimatedHours,
      actualHours,
      completionPercentage,
    },
  });
});

router.put("/projects/:id", async (req, res): Promise<void> => {
  const params = UpdateProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [project] = await db.update(projectsTable).set(parsed.data).where(eq(projectsTable.id, params.data.id)).returning();
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  res.json(project);
});

router.delete("/projects/:id", async (req, res): Promise<void> => {
  const params = DeleteProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [project] = await db.delete(projectsTable).where(eq(projectsTable.id, params.data.id)).returning();
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
