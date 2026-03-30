import { Router, type IRouter } from "express";
import { eq, sql, and, isNull } from "drizzle-orm";
import { db, projectsTable, epicsTable, sprintsTable, tasksTable, usersTable, timeLogsTable } from "@workspace/db";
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

          return { ...sprint, tasks };
        })
      );

      return { ...epic, sprints: sprintsWithTasks };
    })
  );

  const backlogTasks = await db
    .select({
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
    })
    .from(tasksTable)
    .leftJoin(usersTable, eq(tasksTable.ownerId, usersTable.id))
    .where(and(eq(tasksTable.projectId, params.data.id), isNull(tasksTable.sprintId)))
    .orderBy(tasksTable.createdAt);

  let totalTasks = 0;
  let completedTasks = 0;
  let inProgressTasks = 0;
  let todoTasks = 0;
  let estimatedHours = 0;
  let actualHours = 0;

  const countTask = (t: any) => {
    totalTasks++;
    if (t.status === "done") completedTasks++;
    else if (t.status === "in_progress") inProgressTasks++;
    else todoTasks++;
    estimatedHours += t.estimatedHours;
    actualHours += Number(t.actualHours);
  };

  epicsWithSprints.forEach((e) =>
    e.sprints.forEach((s) =>
      s.tasks.forEach(countTask)
    )
  );
  backlogTasks.forEach(countTask);

  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  res.json({
    ...project,
    epics: epicsWithSprints,
    backlog: backlogTasks,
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

router.post("/projects/:id/bulk-import", async (req, res): Promise<void> => {
  const projectId = parseInt(req.params.id);
  if (isNaN(projectId)) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const { rows } = req.body;
  if (!Array.isArray(rows) || rows.length === 0) {
    res.status(400).json({ error: "No rows provided" });
    return;
  }
  if (rows.length > 500) {
    res.status(400).json({ error: "Maximum 500 rows per import" });
    return;
  }

  const validTypes = new Set(["task", "bug", "story", "improvement"]);
  const validStatuses = new Set(["todo", "in_progress", "done", "blocked"]);
  const validPriorities = new Set(["low", "medium", "high", "critical"]);
  const validSprintStatuses = new Set(["planned", "active", "completed"]);

  const results: { created: { sprints: number; tasks: number }; errors: string[] } = {
    created: { sprints: 0, tasks: 0 },
    errors: [],
  };

  const allUsers = await db.select().from(usersTable);
  const userMap = new Map(allUsers.map(u => [u.name.toLowerCase(), u.id]));

  const epics = await db.select().from(epicsTable).where(eq(epicsTable.projectId, projectId));
  const epicMap = new Map(epics.map(e => [e.name.toLowerCase(), e]));

  const allSprints = await db.select().from(sprintsTable).where(
    sql`${sprintsTable.epicId} IN (SELECT id FROM epics WHERE project_id = ${projectId})`
  );
  const sprintCache = new Map<string, number>();
  for (const s of allSprints) {
    sprintCache.set(`${s.epicId}-${s.name.toLowerCase()}`, s.id);
  }

  for (const [idx, row] of rows.entries()) {
    const rowNum = idx + 1;
    try {
      const epicName = (row.epicName || "").trim();
      const sprintName = (row.sprintName || "").trim();
      const taskTitle = (row.taskTitle || "").trim();

      if (!epicName) {
        results.errors.push(`Row ${rowNum}: Epic name is required`);
        continue;
      }

      let epic = epicMap.get(epicName.toLowerCase());
      if (!epic) {
        const [newEpic] = await db.insert(epicsTable).values({ name: epicName, projectId }).returning();
        epic = newEpic;
        epicMap.set(epicName.toLowerCase(), epic);
      }

      if (sprintName) {
        const sprintKey = `${epic.id}-${sprintName.toLowerCase()}`;
        let sprintId = sprintCache.get(sprintKey);

        if (!sprintId) {
          const sprintStatus = row.sprintStatus && validSprintStatuses.has(row.sprintStatus) ? row.sprintStatus : "planned";
          const [newSprint] = await db.insert(sprintsTable).values({
            epicId: epic.id,
            name: sprintName,
            status: sprintStatus,
            startDate: row.sprintStartDate || undefined,
            endDate: row.sprintEndDate || undefined,
          }).returning();
          sprintId = newSprint.id;
          sprintCache.set(sprintKey, sprintId);
          results.created.sprints++;
        }

        if (taskTitle) {
          const type = row.type && validTypes.has(row.type) ? row.type : "task";
          const status = row.status && validStatuses.has(row.status) ? row.status : "todo";
          const priority = row.priority && validPriorities.has(row.priority) ? row.priority : "medium";
          const ownerId = row.assignee ? (userMap.get(row.assignee.trim().toLowerCase()) ?? null) : null;

          await db.insert(tasksTable).values({
            title: taskTitle,
            description: row.description || undefined,
            type,
            status,
            priority,
            estimatedHours: parseFloat(row.estimatedHours) || 0,
            ownerId,
            sprintId,
            projectId,
            startDate: row.startDate || undefined,
            endDate: row.endDate || undefined,
          });
          results.created.tasks++;
        }
      } else if (taskTitle) {
        const type = row.type && validTypes.has(row.type) ? row.type : "task";
        const status = row.status && validStatuses.has(row.status) ? row.status : "todo";
        const priority = row.priority && validPriorities.has(row.priority) ? row.priority : "medium";
        const ownerId = row.assignee ? (userMap.get(row.assignee.trim().toLowerCase()) ?? null) : null;

        await db.insert(tasksTable).values({
          title: taskTitle,
          description: row.description || undefined,
          type,
          status,
          priority,
          estimatedHours: parseFloat(row.estimatedHours) || 0,
          ownerId,
          projectId,
          sprintId: null,
        });
        results.created.tasks++;
      }
    } catch (err: any) {
      results.errors.push(`Row ${rowNum}: ${err.message || "Unknown error"}`);
    }
  }

  res.json(results);
});

export default router;
