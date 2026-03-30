import { Router, type IRouter } from "express";
import { sql, eq, and, inArray, desc, asc, isNotNull, gte, lte } from "drizzle-orm";
import { db, projectsTable, epicsTable, sprintsTable, tasksTable, usersTable, timeLogsTable } from "@workspace/db";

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
    if (row.status === "completed" || row.status === "done") completedTasks += Number(row.count);
    taskDistribution.push({ status: row.status, count: Number(row.count) });
  }

  const [actualResult] = await db
    .select({
      total: sql<number>`COALESCE(sum(${timeLogsTable.hours}), 0)`,
    })
    .from(timeLogsTable);

  const blockedTasks = taskDistribution.find(d => d.status === 'blocked')?.count ?? 0;
  const inProgressTasks = taskDistribution.find(d => d.status === 'in_progress')?.count ?? 0;

  const recentTasks = await db
    .select({
      id: tasksTable.id,
      title: tasksTable.title,
      status: tasksTable.status,
      priority: tasksTable.priority,
      type: tasksTable.type,
      ownerName: usersTable.name,
      updatedAt: tasksTable.createdAt,
    })
    .from(tasksTable)
    .leftJoin(usersTable, eq(tasksTable.ownerId, usersTable.id))
    .orderBy(desc(tasksTable.createdAt))
    .limit(8);

  const projectProgress = await Promise.all(
    projects.map(async (project) => {
      const pTasks = await db
        .select({
          status: tasksTable.status,
          count: sql<number>`count(*)::int`,
        })
        .from(tasksTable)
        .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
        .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
        .where(eq(epicsTable.projectId, project.id))
        .groupBy(tasksTable.status);

      const total = pTasks.reduce((s, r) => s + Number(r.count), 0);
      const done = pTasks.filter(r => r.status === 'done' || r.status === 'completed').reduce((s, r) => s + Number(r.count), 0);

      return {
        projectId: project.id,
        projectName: project.name,
        status: project.status,
        totalTasks: total,
        completedTasks: done,
        progress: total > 0 ? Math.round((done / total) * 100) : 0,
        startDate: project.startDate,
        endDate: project.endDate,
      };
    })
  );

  const upcomingTasks = await db
    .select({
      id: tasksTable.id,
      title: tasksTable.title,
      status: tasksTable.status,
      priority: tasksTable.priority,
      dueDate: tasksTable.endDate,
      ownerName: usersTable.name,
    })
    .from(tasksTable)
    .leftJoin(usersTable, eq(tasksTable.ownerId, usersTable.id))
    .where(
      and(
        isNotNull(tasksTable.endDate),
        sql`${tasksTable.status} != 'done'`
      )
    )
    .orderBy(asc(tasksTable.endDate))
    .limit(5);

  const tasksByPriority = await db
    .select({
      priority: tasksTable.priority,
      count: sql<number>`count(*)::int`,
    })
    .from(tasksTable)
    .groupBy(tasksTable.priority);

  const teamWorkload = await db
    .select({
      userId: usersTable.id,
      userName: usersTable.name,
      role: usersTable.role,
      taskCount: sql<number>`count(${tasksTable.id})::int`,
    })
    .from(usersTable)
    .leftJoin(tasksTable, eq(tasksTable.ownerId, usersTable.id))
    .groupBy(usersTable.id, usersTable.name, usersTable.role)
    .orderBy(desc(sql`count(${tasksTable.id})`));

  const effortByProject = await Promise.all(
    projects.map(async (project) => {
      const [est] = await db
        .select({
          hours: sql<number>`COALESCE(sum(${tasksTable.estimatedHours}), 0)`,
        })
        .from(tasksTable)
        .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
        .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
        .where(eq(epicsTable.projectId, project.id));

      const [act] = await db
        .select({
          hours: sql<number>`COALESCE(sum(${timeLogsTable.hours}), 0)`,
        })
        .from(timeLogsTable)
        .innerJoin(tasksTable, eq(timeLogsTable.taskId, tasksTable.id))
        .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
        .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
        .where(eq(epicsTable.projectId, project.id));

      return {
        projectName: project.name,
        estimated: Number(est?.hours ?? 0),
        actual: Number(act?.hours ?? 0),
      };
    })
  );

  res.json({
    totalProjects,
    activeProjects,
    completedProjects,
    delayedProjects,
    totalTasks,
    completedTasks,
    blockedTasks,
    inProgressTasks,
    totalEstimatedHours,
    totalActualHours: Number(actualResult?.total ?? 0),
    taskDistribution,
    recentTasks,
    projectProgress,
    upcomingTasks,
    tasksByPriority: tasksByPriority.map(r => ({ priority: r.priority, count: Number(r.count) })),
    teamWorkload: teamWorkload.map(r => ({ userId: r.userId, userName: r.userName, role: r.role, taskCount: Number(r.taskCount) })),
    effortByProject,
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

      const [actualResult] = await db
        .select({
          hours: sql<number>`COALESCE(sum(${timeLogsTable.hours}), 0)`,
        })
        .from(timeLogsTable)
        .where(eq(timeLogsTable.userId, user.id));

      const assignedHours = Number(assignedResult?.hours ?? 0);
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

router.get("/dashboard/timesheet", async (req, res): Promise<void> => {
  const weekStart = req.query.weekStart as string | undefined;

  let startDate: Date;
  if (weekStart) {
    startDate = new Date(weekStart);
  } else {
    startDate = new Date();
    const day = startDate.getDay();
    startDate.setDate(startDate.getDate() - day);
  }
  startDate.setHours(0, 0, 0, 0);

  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 6);

  const startStr = startDate.toISOString().split('T')[0];
  const endStr = endDate.toISOString().split('T')[0];

  const rows = await db
    .select({
      logId: timeLogsTable.id,
      userId: timeLogsTable.userId,
      userName: usersTable.name,
      taskId: timeLogsTable.taskId,
      taskTitle: tasksTable.title,
      projectId: projectsTable.id,
      projectName: projectsTable.name,
      hours: timeLogsTable.hours,
      logDate: timeLogsTable.logDate,
    })
    .from(timeLogsTable)
    .innerJoin(usersTable, eq(timeLogsTable.userId, usersTable.id))
    .leftJoin(tasksTable, eq(timeLogsTable.taskId, tasksTable.id))
    .leftJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
    .leftJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
    .leftJoin(projectsTable, eq(epicsTable.projectId, projectsTable.id))
    .where(
      and(
        sql`${timeLogsTable.logDate} >= ${startStr}`,
        sql`${timeLogsTable.logDate} <= ${endStr}`
      )
    )
    .orderBy(usersTable.name, projectsTable.name, tasksTable.title);

  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split('T')[0]);
  }

  type TimesheetRow = {
    userId: number;
    userName: string;
    taskId: number | null;
    taskTitle: string | null;
    projectId: number | null;
    projectName: string | null;
    dailyHours: Record<string, number>;
    total: number;
  };

  const rowMap = new Map<string, TimesheetRow>();

  for (const row of rows) {
    const key = `${row.userId}-${row.taskId ?? 'none'}`;
    if (!rowMap.has(key)) {
      rowMap.set(key, {
        userId: row.userId,
        userName: row.userName,
        taskId: row.taskId,
        taskTitle: row.taskTitle,
        projectId: row.projectId,
        projectName: row.projectName,
        dailyHours: {},
        total: 0,
      });
    }
    const entry = rowMap.get(key)!;
    const dateKey = row.logDate;
    entry.dailyHours[dateKey] = (entry.dailyHours[dateKey] || 0) + Number(row.hours);
    entry.total += Number(row.hours);
  }

  res.json({
    weekStart: startStr,
    weekEnd: endStr,
    dates,
    rows: Array.from(rowMap.values()),
  });
});

router.get("/dashboard/resource-utilization-by-project", async (_req, res): Promise<void> => {
  const projects = await db.select().from(projectsTable);

  const result = await Promise.all(
    projects.map(async (project) => {
      const [planned] = await db
        .select({
          hours: sql<number>`COALESCE(sum(${tasksTable.estimatedHours}), 0)`,
          totalTasks: sql<number>`count(*)::int`,
          doneTasks: sql<number>`count(*) filter (where ${tasksTable.status} in ('done', 'completed'))::int`,
        })
        .from(tasksTable)
        .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
        .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
        .where(eq(epicsTable.projectId, project.id));

      const [actual] = await db
        .select({
          hours: sql<number>`COALESCE(sum(${timeLogsTable.hours}), 0)`,
        })
        .from(timeLogsTable)
        .innerJoin(tasksTable, eq(timeLogsTable.taskId, tasksTable.id))
        .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
        .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
        .where(eq(epicsTable.projectId, project.id));

      const memberRows = await db
        .select({
          userId: tasksTable.ownerId,
          userName: usersTable.name,
          role: usersTable.role,
          estimatedHours: sql<number>`COALESCE(sum(${tasksTable.estimatedHours}), 0)`,
          totalTasks: sql<number>`count(*)::int`,
          doneTasks: sql<number>`count(*) filter (where ${tasksTable.status} in ('done', 'completed'))::int`,
        })
        .from(tasksTable)
        .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
        .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
        .innerJoin(usersTable, eq(tasksTable.ownerId, usersTable.id))
        .where(eq(epicsTable.projectId, project.id))
        .groupBy(tasksTable.ownerId, usersTable.name, usersTable.role);

      const memberActualRows = await db
        .select({
          userId: timeLogsTable.userId,
          hours: sql<number>`COALESCE(sum(${timeLogsTable.hours}), 0)`,
        })
        .from(timeLogsTable)
        .innerJoin(tasksTable, eq(timeLogsTable.taskId, tasksTable.id))
        .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
        .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
        .where(eq(epicsTable.projectId, project.id))
        .groupBy(timeLogsTable.userId);
      const actualMap = new Map(memberActualRows.map(r => [r.userId, Number(r.hours)]));

      const plannedHours = Number(planned?.hours ?? 0);
      const actualHours = Number(actual?.hours ?? 0);

      return {
        projectId: project.id,
        projectName: project.name,
        status: project.status,
        plannedHours,
        actualHours,
        variance: plannedHours - actualHours,
        totalTasks: Number(planned?.totalTasks ?? 0),
        completedTasks: Number(planned?.doneTasks ?? 0),
        members: memberRows.map(m => ({
          userId: m.userId,
          userName: m.userName,
          role: m.role,
          plannedHours: Number(m.estimatedHours),
          actualHours: actualMap.get(m.userId!) ?? 0,
          totalTasks: Number(m.totalTasks),
          completedTasks: Number(m.doneTasks),
        })),
      };
    })
  );

  res.json(result);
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
        if (row.status === "completed" || row.status === "done") completedTasks = count;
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

router.get("/dashboard/resource-utilization/:projectId", async (req, res): Promise<void> => {
  const projectId = parseInt(req.params.projectId);
  if (isNaN(projectId)) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const taskOwners = await db
    .select({
      ownerId: tasksTable.ownerId,
      estimatedHours: sql<number>`COALESCE(sum(${tasksTable.estimatedHours}), 0)`,
      totalTasks: sql<number>`count(*)::int`,
      doneTasks: sql<number>`count(*) filter (where ${tasksTable.status} in ('done', 'completed'))::int`,
      inProgressTasks: sql<number>`count(*) filter (where ${tasksTable.status} = 'in_progress')::int`,
      todoTasks: sql<number>`count(*) filter (where ${tasksTable.status} = 'todo')::int`,
      blockedTasks: sql<number>`count(*) filter (where ${tasksTable.status} = 'blocked')::int`,
    })
    .from(tasksTable)
    .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
    .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
    .where(and(eq(epicsTable.projectId, projectId), sql`${tasksTable.ownerId} is not null`))
    .groupBy(tasksTable.ownerId);

  const ownerIds = taskOwners.map(t => t.ownerId!).filter(Boolean);
  if (ownerIds.length === 0) {
    res.json([]);
    return;
  }

  const users = await db
    .select()
    .from(usersTable)
    .where(inArray(usersTable.id, ownerIds));
  const userMap = new Map(users.map(u => [u.id, u]));

  const actualHoursRows = await db
    .select({
      userId: timeLogsTable.userId,
      hours: sql<number>`COALESCE(sum(${timeLogsTable.hours}), 0)`,
    })
    .from(timeLogsTable)
    .innerJoin(tasksTable, eq(timeLogsTable.taskId, tasksTable.id))
    .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
    .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
    .where(eq(epicsTable.projectId, projectId))
    .groupBy(timeLogsTable.userId);
  const actualMap = new Map(actualHoursRows.map(r => [r.userId, Number(r.hours)]));

  const epicBreakdown = await db
    .select({
      ownerId: tasksTable.ownerId,
      epicId: epicsTable.id,
      epicName: epicsTable.name,
      estimatedHours: sql<number>`COALESCE(sum(${tasksTable.estimatedHours}), 0)`,
      totalTasks: sql<number>`count(*)::int`,
      doneTasks: sql<number>`count(*) filter (where ${tasksTable.status} in ('done', 'completed'))::int`,
    })
    .from(tasksTable)
    .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
    .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
    .where(and(eq(epicsTable.projectId, projectId), sql`${tasksTable.ownerId} is not null`))
    .groupBy(tasksTable.ownerId, epicsTable.id, epicsTable.name);

  const epicsByOwner = new Map<number, any[]>();
  for (const row of epicBreakdown) {
    if (!row.ownerId) continue;
    if (!epicsByOwner.has(row.ownerId)) epicsByOwner.set(row.ownerId, []);
    epicsByOwner.get(row.ownerId)!.push({
      epicId: row.epicId,
      epicName: row.epicName,
      estimatedHours: Number(row.estimatedHours),
      totalTasks: Number(row.totalTasks),
      doneTasks: Number(row.doneTasks),
    });
  }

  const result = taskOwners.map(t => {
    const user = userMap.get(t.ownerId!);
    const assignedHours = Number(t.estimatedHours);
    const actualHours = actualMap.get(t.ownerId!) ?? 0;
    const availableHours = (user?.availableHoursPerWeek ?? 40) * 4;
    const utilizationPercentage = availableHours > 0 ? Math.round((assignedHours / availableHours) * 100) : 0;

    return {
      userId: t.ownerId!,
      userName: user?.name ?? "Unknown",
      role: user?.role ?? "team_member",
      availableHours,
      assignedHours,
      actualHours,
      utilizationPercentage,
      totalTasks: Number(t.totalTasks),
      doneTasks: Number(t.doneTasks),
      inProgressTasks: Number(t.inProgressTasks),
      todoTasks: Number(t.todoTasks),
      blockedTasks: Number(t.blockedTasks),
      epics: epicsByOwner.get(t.ownerId!) ?? [],
    };
  });

  res.json(result);
});

router.get("/dashboard/project-status/:id", async (req, res): Promise<void> => {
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

  const epics = await db.select().from(epicsTable).where(eq(epicsTable.projectId, projectId));
  const epicIds = epics.map(e => e.id);

  let allSprints: any[] = [];
  if (epicIds.length > 0) {
    allSprints = await db
      .select({
        id: sprintsTable.id,
        name: sprintsTable.name,
        startDate: sprintsTable.startDate,
        endDate: sprintsTable.endDate,
        epicId: sprintsTable.epicId,
        epicName: epicsTable.name,
      })
      .from(sprintsTable)
      .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
      .where(sql`${sprintsTable.epicId} IN (${sql.join(epicIds.map(id => sql`${id}`), sql`, `)})`);
  }

  const sprintDetails = await Promise.all(
    allSprints.map(async (sprint) => {
      const tasks = await db
        .select({
          id: tasksTable.id,
          title: tasksTable.title,
          status: tasksTable.status,
          estimatedHours: tasksTable.estimatedHours,
        })
        .from(tasksTable)
        .where(eq(tasksTable.sprintId, sprint.id));

      const totalTasks = tasks.length;
      const completedTasks = tasks.filter(t => t.status === "completed" || t.status === "done").length;
      const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      const today = new Date().toISOString().split("T")[0];
      const isOverdue = sprint.endDate && sprint.endDate < today && progress < 100;
      let overdueDays = 0;
      if (isOverdue && sprint.endDate) {
        const end = new Date(sprint.endDate);
        const now = new Date(today);
        overdueDays = Math.ceil((now.getTime() - end.getTime()) / (1000 * 60 * 60 * 24));
      }

      return {
        id: sprint.id,
        name: sprint.name,
        epicName: sprint.epicName,
        startDate: sprint.startDate,
        endDate: sprint.endDate,
        totalTasks,
        completedTasks,
        progress,
        isOverdue: !!isOverdue,
        overdueDays,
      };
    })
  );

  const totalTasks = sprintDetails.reduce((sum, s) => sum + s.totalTasks, 0);
  const completedTasks = sprintDetails.reduce((sum, s) => sum + s.completedTasks, 0);
  const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const overdueSprints = sprintDetails.filter(s => s.isOverdue);
  const onTimeSprints = sprintDetails.filter(s => !s.isOverdue);

  let overallStatus: "on_time" | "slight_delay" | "delay" = "on_time";
  if (overdueSprints.length > 0) {
    const maxOverdue = Math.max(...overdueSprints.map(s => s.overdueDays));
    overallStatus = maxOverdue > 14 ? "delay" : "slight_delay";
  }

  const today = new Date();
  const dayOfWeek = today.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const currentWeekStart = new Date(today);
  currentWeekStart.setDate(today.getDate() + mondayOffset);
  const currentWeekEnd = new Date(currentWeekStart);
  currentWeekEnd.setDate(currentWeekStart.getDate() + 6);

  const prevWeekStart = new Date(currentWeekStart);
  prevWeekStart.setDate(currentWeekStart.getDate() - 7);
  const prevWeekEnd = new Date(currentWeekStart);
  prevWeekEnd.setDate(currentWeekStart.getDate() - 1);

  const nextWeekStart = new Date(currentWeekEnd);
  nextWeekStart.setDate(currentWeekEnd.getDate() + 1);
  const nextWeekEnd = new Date(nextWeekStart);
  nextWeekEnd.setDate(nextWeekStart.getDate() + 6);

  const fmt = (d: Date) => d.toISOString().split("T")[0];

  const sprintInRange = (s: any, start: Date, end: Date) => {
    if (!s.startDate && !s.endDate) return false;
    const sStart = s.startDate ? new Date(s.startDate) : null;
    const sEnd = s.endDate ? new Date(s.endDate) : null;
    if (sStart && sEnd) return sStart <= end && sEnd >= start;
    if (sStart) return sStart >= start && sStart <= end;
    if (sEnd) return sEnd >= start && sEnd <= end;
    return false;
  };

  const currentWeekSprints = sprintDetails.filter(s => sprintInRange(s, currentWeekStart, currentWeekEnd));
  const previousWeekSprints = sprintDetails.filter(s => sprintInRange(s, prevWeekStart, prevWeekEnd));
  const upcomingWeekSprints = sprintDetails.filter(s => sprintInRange(s, nextWeekStart, nextWeekEnd));

  const [taskHours] = await db
    .select({
      estimated: sql<number>`COALESCE(sum(${tasksTable.estimatedHours}), 0)`,
    })
    .from(tasksTable)
    .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
    .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
    .where(eq(epicsTable.projectId, projectId));

  const [actualHoursResult] = await db
    .select({
      hours: sql<number>`COALESCE(sum(${timeLogsTable.hours}), 0)`,
    })
    .from(timeLogsTable)
    .innerJoin(tasksTable, eq(timeLogsTable.taskId, tasksTable.id))
    .innerJoin(sprintsTable, eq(tasksTable.sprintId, sprintsTable.id))
    .innerJoin(epicsTable, eq(sprintsTable.epicId, epicsTable.id))
    .where(eq(epicsTable.projectId, projectId));

  const summaryMessages: string[] = [];
  if (onTimeSprints.length === allSprints.length) {
    summaryMessages.push("All sprint(s) are running on time.");
  } else {
    summaryMessages.push(`${overdueSprints.length} sprint(s) are overdue.`);
  }

  res.json({
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      status: project.status,
      startDate: project.startDate,
      endDate: project.endDate,
    },
    overallStatus,
    overallProgress,
    totalTasks,
    completedTasks,
    estimatedHours: Number(taskHours?.estimated ?? 0),
    actualHours: Number(actualHoursResult?.hours ?? 0),
    summaryMessages,
    overdueSprints,
    currentWeekSprints,
    previousWeekSprints,
    upcomingWeekSprints,
    allSprints: sprintDetails,
    dateRange: {
      currentWeek: { start: fmt(currentWeekStart), end: fmt(currentWeekEnd) },
      previousWeek: { start: fmt(prevWeekStart), end: fmt(prevWeekEnd) },
      upcomingWeek: { start: fmt(nextWeekStart), end: fmt(nextWeekEnd) },
    },
  });
});

export default router;
