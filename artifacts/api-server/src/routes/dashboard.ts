import { Router, type IRouter } from "express";
import { sql, eq } from "drizzle-orm";
import { db, projectsTable, epicsTable, sprintsTable, tasksTable, subtasksTable, usersTable, timeLogsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const projects = await db.select().from(projectsTable);

  const totalProjects = projects.length;
  const activeProjects = projects.filter((p) => p.status === "in_progress").length;
  const completedProjects = projects.filter((p) => p.status === "completed").length;
  const delayedProjects = projects.filter((p) => p.status === "delayed").length;

  const taskStats = await db
    .select({
      status: tasksTable.status,
      count: sql<number>`count(*)::int`,
      estimatedHours: sql<number>`COALESCE(sum(${tasksTable.estimatedHours}), 0)`,
    })
    .from(tasksTable)
    .groupBy(tasksTable.status);

  let totalTasks = 0;
  let completedTasks = 0;
  let totalEstimatedHours = 0;
  const taskDistribution: { status: string; count: number }[] = [];

  for (const row of taskStats) {
    totalTasks += Number(row.count);
    totalEstimatedHours += Number(row.estimatedHours);
    if (row.status === "completed") completedTasks = Number(row.count);
    taskDistribution.push({ status: row.status, count: Number(row.count) });
  }

  const [actualResult] = await db
    .select({
      total: sql<number>`COALESCE(sum(${timeLogsTable.hours}), 0)`,
    })
    .from(timeLogsTable);

  res.json({
    totalProjects,
    activeProjects,
    completedProjects,
    delayedProjects,
    totalTasks,
    completedTasks,
    totalEstimatedHours,
    totalActualHours: Number(actualResult?.total ?? 0),
    taskDistribution,
  });
});

router.get("/dashboard/resource-utilization", async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable);

  const utilization = await Promise.all(
    users.map(async (user) => {
      const [assignedResult] = await db
        .select({
          hours: sql<number>`COALESCE(sum(${tasksTable.estimatedHours}), 0)`,
        })
        .from(tasksTable)
        .where(eq(tasksTable.ownerId, user.id));

      const [subtaskAssigned] = await db
        .select({
          hours: sql<number>`COALESCE(sum(${subtasksTable.estimatedHours}), 0)`,
        })
        .from(subtasksTable)
        .where(eq(subtasksTable.ownerId, user.id));

      const [actualResult] = await db
        .select({
          hours: sql<number>`COALESCE(sum(${timeLogsTable.hours}), 0)`,
        })
        .from(timeLogsTable)
        .where(eq(timeLogsTable.userId, user.id));

      const assignedHours = Number(assignedResult?.hours ?? 0) + Number(subtaskAssigned?.hours ?? 0);
      const actualHours = Number(actualResult?.hours ?? 0);
      const availableHours = user.availableHoursPerWeek * 4;
      const utilizationPercentage = availableHours > 0 ? Math.round((actualHours / availableHours) * 100) : 0;

      const projectAllocations = await db
        .select({
          projectId: projectsTable.id,
          projectName: projectsTable.name,
          assignedHours: sql<number>`COALESCE(sum(${tasksTable.estimatedHours}), 0)`,
        })
        .from(tasksTable)
        .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
        .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
        .innerJoin(projectsTable, eq(epicsTable.projectId, projectsTable.id))
        .where(eq(tasksTable.ownerId, user.id))
        .groupBy(projectsTable.id, projectsTable.name);

      const projectActualHours = await db
        .select({
          projectId: projectsTable.id,
          hours: sql<number>`COALESCE(sum(${timeLogsTable.hours}), 0)`,
        })
        .from(timeLogsTable)
        .innerJoin(tasksTable, eq(timeLogsTable.taskId, tasksTable.id))
        .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
        .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
        .innerJoin(projectsTable, eq(epicsTable.projectId, projectsTable.id))
        .where(eq(timeLogsTable.userId, user.id))
        .groupBy(projectsTable.id);

      const actualHoursMap = new Map(projectActualHours.map((p) => [p.projectId, Number(p.hours)]));

      return {
        userId: user.id,
        userName: user.name,
        role: user.role,
        availableHours,
        assignedHours,
        actualHours,
        utilizationPercentage,
        projects: projectAllocations.map((p) => ({
          projectId: p.projectId,
          projectName: p.projectName,
          assignedHours: Number(p.assignedHours),
          actualHours: actualHoursMap.get(p.projectId) ?? 0,
        })),
      };
    })
  );

  res.json(utilization);
});

router.get("/dashboard/project-status", async (_req, res): Promise<void> => {
  const projects = await db.select().from(projectsTable);

  const report = await Promise.all(
    projects.map(async (project) => {
      const taskRows = await db
        .select({
          status: tasksTable.status,
          count: sql<number>`count(*)::int`,
          estimatedHours: sql<number>`COALESCE(sum(${tasksTable.estimatedHours}), 0)`,
        })
        .from(tasksTable)
        .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
        .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
        .where(eq(epicsTable.projectId, project.id))
        .groupBy(tasksTable.status);

      let totalTasks = 0;
      let completedTasks = 0;
      let inProgressTasks = 0;
      let todoTasks = 0;
      let estimatedHours = 0;

      for (const row of taskRows) {
        const count = Number(row.count);
        totalTasks += count;
        estimatedHours += Number(row.estimatedHours);
        if (row.status === "completed") completedTasks = count;
        else if (row.status === "in_progress") inProgressTasks = count;
        else todoTasks = count;
      }

      const [actualResult] = await db
        .select({
          hours: sql<number>`COALESCE(sum(${timeLogsTable.hours}), 0)`,
        })
        .from(timeLogsTable)
        .innerJoin(tasksTable, eq(timeLogsTable.taskId, tasksTable.id))
        .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
        .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
        .where(eq(epicsTable.projectId, project.id));

      const actualHours = Number(actualResult?.hours ?? 0);
      const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      return {
        projectId: project.id,
        projectName: project.name,
        status: project.status,
        completionPercentage,
        totalTasks,
        completedTasks,
        inProgressTasks,
        todoTasks,
        estimatedHours,
        actualHours,
        variance: estimatedHours - actualHours,
        startDate: project.startDate,
        endDate: project.endDate,
      };
    })
  );

  res.json(report);
});

export default router;
