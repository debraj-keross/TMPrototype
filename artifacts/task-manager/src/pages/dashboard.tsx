import React from "react";
import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BadgeCustom } from "@/components/ui/badge-custom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FolderKanban, CheckCircle2, AlertCircle, Clock, LayoutList,
  ListTodo, AlertTriangle, ArrowUpRight, CalendarClock, Users, TrendingUp
} from "lucide-react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from "recharts";
import { Link, useLocation } from "wouter";

const STATUS_COLORS: Record<string, string> = {
  todo: 'hsl(var(--muted-foreground))',
  in_progress: 'hsl(var(--primary))',
  done: 'hsl(var(--success))',
  blocked: 'hsl(var(--destructive))',
  completed: 'hsl(var(--success))',
};

const PRIORITY_COLORS: Record<string, string> = {
  low: '#6b7280',
  medium: 'hsl(var(--primary))',
  high: 'hsl(var(--warning))',
  critical: 'hsl(var(--destructive))',
};

const PRIORITY_BADGE: Record<string, string> = {
  low: 'blue',
  medium: 'yellow',
  high: 'orange',
  critical: 'red',
};

const STATUS_BADGE: Record<string, string> = {
  todo: 'blue',
  in_progress: 'yellow',
  done: 'green',
  blocked: 'red',
};

const TYPE_ICONS: Record<string, string> = {
  task: 'T',
  bug: 'B',
  story: 'S',
  improvement: 'I',
};

const PROJECT_STATUS_COLORS: Record<string, string> = {
  in_progress: 'yellow',
  completed: 'green',
  planning: 'blue',
  on_hold: 'orange',
  cancelled: 'red',
  delayed: 'red',
};

export default function Dashboard() {
  const { data: summary, isLoading, isError } = useGetDashboardSummary();
  const [, setLocation] = useLocation();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted rounded animate-pulse"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-muted rounded-2xl animate-pulse"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-64 bg-muted rounded-2xl animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  if (isError || !summary) {
    return (
      <div className="p-8 text-center bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">
        Failed to load dashboard summary. Please try again.
      </div>
    );
  }

  const completionPercentage = summary.totalTasks > 0
    ? Math.round((summary.completedTasks / summary.totalTasks) * 100)
    : 0;

  const statCards = [
    { title: "Total Projects", value: summary.totalProjects, icon: LayoutList, color: "text-primary", bg: "bg-primary/10" },
    { title: "Active Projects", value: summary.activeProjects, icon: FolderKanban, color: "text-warning", bg: "bg-warning/10" },
    { title: "In Progress", value: summary.inProgressTasks, icon: ArrowUpRight, color: "text-blue-400", bg: "bg-blue-400/10", subtitle: "tasks" },
    { title: "Blocked", value: summary.blockedTasks, icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive/10", subtitle: "tasks" },
    { title: "Total Tasks", value: summary.totalTasks, icon: ListTodo, color: "text-primary", bg: "bg-primary/10" },
    { title: "Completed", value: summary.completedTasks, icon: CheckCircle2, color: "text-success", bg: "bg-success/10", subtitle: `${completionPercentage}%` },
  ];

  const effortData = summary.effortByProject.filter(e => e.estimated > 0 || e.actual > 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome back. Here's what's happening across your projects.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((stat, i) => (
          <Card key={i} className="border-border hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-lg ${stat.bg}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
                {stat.subtitle && (
                  <span className="text-xs text-muted-foreground">{stat.subtitle}</span>
                )}
              </div>
              <p className="text-2xl font-display font-bold text-foreground">{stat.value}</p>
              <p className="text-xs font-medium text-muted-foreground mt-0.5">{stat.title}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="border-border lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Effort by Project
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="space-y-3">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-medium">Task Completion</p>
                    <p className="text-2xl font-bold">{summary.completedTasks} <span className="text-lg text-muted-foreground font-normal">/ {summary.totalTasks}</span></p>
                  </div>
                  <span className="text-xl font-bold text-success">{completionPercentage}%</span>
                </div>
                <div className="h-2.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-success transition-all duration-1000 ease-out rounded-full"
                    style={{ width: `${completionPercentage}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-medium">Hours Logged</p>
                    <p className="text-2xl font-bold">{summary.totalActualHours} <span className="text-lg text-muted-foreground font-normal">/ {summary.totalEstimatedHours}</span></p>
                  </div>
                  <div className="p-2 bg-primary/10 rounded-lg text-primary">
                    <Clock className="h-4 w-4" />
                  </div>
                </div>
                <div className="h-2.5 w-full bg-secondary rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-1000 ease-out rounded-full ${summary.totalActualHours > summary.totalEstimatedHours ? 'bg-destructive' : 'bg-primary'}`}
                    style={{ width: `${Math.min(100, (summary.totalActualHours / (summary.totalEstimatedHours || 1)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {effortData.length > 0 && (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={effortData} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="projectName" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }}
                      labelStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                    <Bar dataKey="estimated" name="Estimated" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="actual" name="Actual" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-lg">Task Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {summary.taskDistribution.length > 0 ? (
              <div className="h-48 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.taskDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="count"
                      nameKey="status"
                    >
                      {summary.taskDistribution.map((entry) => (
                        <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || 'hsl(var(--muted-foreground))'} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <p className="text-3xl font-bold">{summary.totalTasks}</p>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted-foreground">
                No tasks data available
              </div>
            )}

            <div className="space-y-2 mt-2">
              {summary.taskDistribution.map((dist) => (
                <div key={dist.status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[dist.status] || 'hsl(var(--muted-foreground))' }}></div>
                    <span className="text-sm capitalize">{dist.status.replace('_', ' ')}</span>
                  </div>
                  <span className="font-medium text-sm">{dist.count}</span>
                </div>
              ))}
            </div>

            {summary.tasksByPriority.length > 0 && (
              <>
                <div className="border-t border-border my-4"></div>
                <p className="text-xs text-muted-foreground uppercase font-medium mb-3">By Priority</p>
                <div className="space-y-2">
                  {summary.tasksByPriority.map((p) => (
                    <div key={p.priority} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PRIORITY_COLORS[p.priority] || 'hsl(var(--muted-foreground))' }}></div>
                        <span className="text-sm capitalize">{p.priority}</span>
                      </div>
                      <span className="font-medium text-sm">{p.count}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="border-border lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-primary" />
                Recent Tasks
              </CardTitle>
              <button
                className="text-xs text-primary hover:underline"
                onClick={() => setLocation('/my-tasks')}
              >
                View All
              </button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/30 hover:bg-secondary/30">
                  <TableHead className="px-4 py-2.5 font-semibold text-xs uppercase text-muted-foreground">Task</TableHead>
                  <TableHead className="px-4 py-2.5 font-semibold text-xs uppercase text-muted-foreground">Assignee</TableHead>
                  <TableHead className="px-4 py-2.5 font-semibold text-xs uppercase text-muted-foreground">Status</TableHead>
                  <TableHead className="px-4 py-2.5 font-semibold text-xs uppercase text-muted-foreground">Priority</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.recentTasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="px-4 py-6 text-center text-muted-foreground text-sm">
                      No tasks yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  summary.recentTasks.map((task) => (
                    <TableRow key={task.id} className="hover:bg-secondary/20">
                      <TableCell className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="h-6 w-6 rounded bg-secondary flex items-center justify-center text-xs font-bold text-muted-foreground shrink-0">
                            {TYPE_ICONS[task.type] || 'T'}
                          </span>
                          <span className="text-sm font-medium truncate max-w-[250px]">{task.title}</span>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-2.5">
                        {task.ownerName ? (
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                              {task.ownerName.charAt(0)}
                            </div>
                            <span className="text-sm text-muted-foreground truncate">{task.ownerName}</span>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-2.5">
                        <BadgeCustom variant={(STATUS_BADGE[task.status] || 'blue') as any} size="sm">
                          {task.status.replace('_', ' ')}
                        </BadgeCustom>
                      </TableCell>
                      <TableCell className="px-4 py-2.5">
                        <BadgeCustom variant={(PRIORITY_BADGE[task.priority] || 'blue') as any} size="sm">
                          {task.priority}
                        </BadgeCustom>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-border">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="font-display text-lg flex items-center gap-2">
                  <FolderKanban className="h-5 w-5 text-warning" />
                  Projects
                </CardTitle>
                <button
                  className="text-xs text-primary hover:underline"
                  onClick={() => setLocation('/projects')}
                >
                  View All
                </button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {summary.projectProgress.map((proj) => (
                <div
                  key={proj.projectId}
                  className="p-3 rounded-lg border border-border hover:bg-secondary/20 transition-colors cursor-pointer"
                  onClick={() => setLocation(`/projects/${proj.projectId}`)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-sm truncate pr-2">{proj.projectName}</h4>
                    <BadgeCustom variant={(PROJECT_STATUS_COLORS[proj.status] || 'blue') as any} size="sm">
                      {proj.status.replace('_', ' ')}
                    </BadgeCustom>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-700 rounded-full"
                        style={{ width: `${proj.progress}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-muted-foreground w-10 text-right">{proj.progress}%</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5">
                    {proj.completedTasks}/{proj.totalTasks} tasks completed
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="font-display text-lg flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-400" />
                  Team Workload
                </CardTitle>
                <button
                  className="text-xs text-primary hover:underline"
                  onClick={() => setLocation('/resources')}
                >
                  Details
                </button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {summary.teamWorkload.map((member) => {
                const maxTasks = Math.max(...summary.teamWorkload.map(m => m.taskCount), 1);
                const pct = Math.round((member.taskCount / maxTasks) * 100);

                return (
                  <div key={member.userId} className="flex items-center gap-3">
                    <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                      {member.userName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium truncate">{member.userName}</span>
                        <span className="text-xs text-muted-foreground shrink-0 ml-2">{member.taskCount} tasks</span>
                      </div>
                      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 transition-all duration-700 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
