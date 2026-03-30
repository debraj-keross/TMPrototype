import React, { useState, useMemo } from "react";
import { useGetResourceUtilization, useGetResourceUtilizationByProject, useGetTimesheet } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BadgeCustom } from "@/components/ui/badge-custom";
import { TrendingUp, Users, FolderKanban, ChevronDown, ChevronRight, ChevronLeft, CalendarDays } from "lucide-react";

const statusColors: Record<string, string> = {
  in_progress: "yellow",
  completed: "green",
  planning: "blue",
  on_hold: "orange",
  cancelled: "red",
};

const statusLabels: Record<string, string> = {
  in_progress: "In Progress",
  completed: "Completed",
  planning: "Planning",
  on_hold: "On Hold",
  cancelled: "Cancelled",
};

const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDateHeader(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  const day = d.getDate().toString().padStart(2, '0');
  const mon = monthNames[d.getMonth()];
  const dayName = dayNames[d.getDay()];
  return `${day}-${mon}, ${dayName}`;
}

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  return d.toISOString().split('T')[0];
}

export default function Resources() {
  const { data: resources, isLoading: loadingTeam } = useGetResourceUtilization();
  const { data: projectResources, isLoading: loadingProject } = useGetResourceUtilizationByProject();
  const [expandedProjects, setExpandedProjects] = useState<Record<number, boolean>>({});

  const [weekOffset, setWeekOffset] = useState(0);
  const currentWeekStart = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + weekOffset * 7);
    return getWeekStart(d);
  }, [weekOffset]);

  const { data: timesheet, isLoading: loadingTimesheet } = useGetTimesheet({ weekStart: currentWeekStart });

  const toggleProject = (id: number) => {
    setExpandedProjects(prev => ({ ...prev, [id]: !prev[id] }));
  };

  if (loadingTeam && loadingProject) return <div className="p-8 text-muted-foreground">Loading resources...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Resource Utilisation</h1>
        <p className="text-muted-foreground mt-1">Monitor team capacity and workload across all projects.</p>
      </div>

      <Tabs defaultValue="team" className="space-y-6">
        <TabsList>
          <TabsTrigger value="team" className="gap-2">
            <Users className="h-4 w-4" />
            Team Member View
          </TabsTrigger>
          <TabsTrigger value="project" className="gap-2">
            <FolderKanban className="h-4 w-4" />
            Project View
          </TabsTrigger>
          <TabsTrigger value="timesheet" className="gap-2">
            <CalendarDays className="h-4 w-4" />
            Timesheet
          </TabsTrigger>
        </TabsList>

        <TabsContent value="team">
          <Card className="border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                  <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground">Team Member</TableHead>
                  <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground text-center">Capacity (Monthly)</TableHead>
                  <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground text-center">Planned</TableHead>
                  <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground text-center">Actual</TableHead>
                  <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground w-1/3">Utilisation %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resources?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                      No resource data available.
                    </TableCell>
                  </TableRow>
                ) : (
                  resources?.map((res) => {
                    let colorClass = "bg-success";
                    if (res.utilizationPercentage > 110) colorClass = "bg-destructive";
                    else if (res.utilizationPercentage > 90) colorClass = "bg-warning";
                    else if (res.utilizationPercentage < 50) colorClass = "bg-muted-foreground";

                    return (
                      <React.Fragment key={res.userId}>
                        <TableRow className="group">
                          <TableCell className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                                {res.userName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-semibold text-foreground">{res.userName}</p>
                                <p className="text-xs text-muted-foreground">{res.role?.replace('_', ' ').toUpperCase()}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="px-6 py-4 text-center font-medium">{res.availableHours}h</TableCell>
                          <TableCell className="px-6 py-4 text-center font-medium">{res.assignedHours}h</TableCell>
                          <TableCell className="px-6 py-4 text-center font-medium">{res.actualHours}h</TableCell>
                          <TableCell className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex-1 h-2.5 bg-secondary rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${colorClass} transition-all duration-1000`}
                                  style={{ width: `${Math.min(res.utilizationPercentage, 100)}%` }}
                                />
                              </div>
                              <span className="font-bold w-12 text-right">{Math.round(res.utilizationPercentage)}%</span>
                            </div>
                          </TableCell>
                        </TableRow>
                        {res.projects && res.projects.length > 0 && (
                          <TableRow className="border-t-0 hidden group-hover:table-row bg-secondary/10">
                            <TableCell colSpan={5} className="px-6 pb-4 pt-1">
                              <div className="pl-14 pr-4">
                                <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center"><TrendingUp className="h-3 w-3 mr-1"/> Project Breakdown</p>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                  {res.projects.map(p => (
                                    <div key={p.projectId} className="text-xs bg-background border border-border p-2 rounded-lg flex justify-between">
                                      <span className="truncate pr-2 font-medium">{p.projectName}</span>
                                      <span className="shrink-0 text-muted-foreground">{p.actualHours}h logged</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="project">
          <div className="space-y-4">
            {projectResources?.length === 0 ? (
              <Card className="border-dashed border-border">
                <CardContent className="p-8 text-center text-muted-foreground">
                  No project data available.
                </CardContent>
              </Card>
            ) : (
              projectResources?.map((proj) => {
                const isExpanded = expandedProjects[proj.projectId] ?? false;
                const completionPct = proj.totalTasks > 0 ? Math.round((proj.completedTasks / proj.totalTasks) * 100) : 0;
                const varianceIsPositive = proj.variance >= 0;

                return (
                  <Card key={proj.projectId} className="border-border overflow-hidden">
                    <div
                      className="p-5 flex items-center justify-between cursor-pointer hover:bg-secondary/30 transition-colors"
                      onClick={() => toggleProject(proj.projectId)}
                    >
                      <div className="flex items-center gap-3">
                        {isExpanded ? <ChevronDown className="h-5 w-5 text-muted-foreground" /> : <ChevronRight className="h-5 w-5 text-muted-foreground" />}
                        <div>
                          <div className="flex items-center gap-3">
                            <h3 className="font-semibold text-lg">{proj.projectName}</h3>
                            <BadgeCustom variant={statusColors[proj.status] as any || "blue"}>
                              {statusLabels[proj.status] || proj.status}
                            </BadgeCustom>
                          </div>
                          <p className="text-sm text-muted-foreground mt-0.5">
                            {proj.totalTasks} tasks · {completionPct}% complete · {proj.members.length} member{proj.members.length !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6 text-sm">
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground uppercase font-medium">Planned</p>
                          <p className="font-bold text-blue-400">{proj.plannedHours}h</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground uppercase font-medium">Actual</p>
                          <p className="font-bold text-green-400">{proj.actualHours}h</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground uppercase font-medium">Variance</p>
                          <p className={`font-bold ${varianceIsPositive ? 'text-green-400' : 'text-red-400'}`}>
                            {varianceIsPositive ? '+' : ''}{proj.variance}h
                          </p>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-border">
                        <div className="p-4 bg-secondary/10">
                          <div className="flex items-center gap-4 mb-4">
                            <div className="flex-1">
                              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                                <span>Overall Progress</span>
                                <span>{proj.actualHours}h / {proj.plannedHours}h</span>
                              </div>
                              <div className="h-2.5 bg-secondary rounded-full overflow-hidden flex">
                                <div
                                  className="h-full bg-blue-500 transition-all duration-700"
                                  style={{ width: `${proj.plannedHours > 0 ? Math.min((proj.actualHours / proj.plannedHours) * 100, 100) : 0}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-secondary/30 hover:bg-secondary/30">
                              <TableHead className="px-6 py-3 font-semibold text-xs uppercase text-muted-foreground">Team Member</TableHead>
                              <TableHead className="px-6 py-3 font-semibold text-xs uppercase text-muted-foreground text-center">Tasks</TableHead>
                              <TableHead className="px-6 py-3 font-semibold text-xs uppercase text-muted-foreground text-center">Completed</TableHead>
                              <TableHead className="px-6 py-3 font-semibold text-xs uppercase text-muted-foreground text-center">Planned Hours</TableHead>
                              <TableHead className="px-6 py-3 font-semibold text-xs uppercase text-muted-foreground text-center">Actual Hours</TableHead>
                              <TableHead className="px-6 py-3 font-semibold text-xs uppercase text-muted-foreground w-1/4">Planned vs Actual</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {proj.members.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={6} className="px-6 py-6 text-center text-muted-foreground text-sm">
                                  No team members assigned to this project.
                                </TableCell>
                              </TableRow>
                            ) : (
                              proj.members.map((member) => {
                                const pct = member.plannedHours > 0 ? Math.round((member.actualHours / member.plannedHours) * 100) : 0;
                                let barColor = "bg-blue-500";
                                if (pct > 100) barColor = "bg-red-500";
                                else if (pct > 80) barColor = "bg-yellow-500";

                                return (
                                  <TableRow key={member.userId}>
                                    <TableCell className="px-6 py-3">
                                      <div className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                                          {member.userName.charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                          <p className="font-medium text-sm">{member.userName}</p>
                                          <p className="text-xs text-muted-foreground">{member.role?.replace('_', ' ').toUpperCase()}</p>
                                        </div>
                                      </div>
                                    </TableCell>
                                    <TableCell className="px-6 py-3 text-center font-medium">{member.totalTasks}</TableCell>
                                    <TableCell className="px-6 py-3 text-center font-medium text-green-400">{member.completedTasks}</TableCell>
                                    <TableCell className="px-6 py-3 text-center font-medium text-blue-400">{member.plannedHours}h</TableCell>
                                    <TableCell className="px-6 py-3 text-center font-medium text-green-400">{member.actualHours}h</TableCell>
                                    <TableCell className="px-6 py-3">
                                      <div className="flex items-center gap-3">
                                        <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden relative">
                                          <div
                                            className="absolute inset-y-0 left-0 bg-blue-500/30 rounded-full"
                                            style={{ width: '100%' }}
                                          />
                                          <div
                                            className={`absolute inset-y-0 left-0 ${barColor} rounded-full transition-all duration-700`}
                                            style={{ width: `${Math.min(pct, 100)}%` }}
                                          />
                                        </div>
                                        <span className="text-xs font-bold w-10 text-right">{pct}%</span>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                );
                              })
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        </TabsContent>

        <TabsContent value="timesheet">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setWeekOffset(prev => prev - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="text-center min-w-[200px]">
                  <h3 className="font-semibold text-sm">
                    {timesheet?.weekStart && timesheet?.weekEnd
                      ? `${formatDateHeader(timesheet.weekStart)} — ${formatDateHeader(timesheet.weekEnd)}`
                      : 'Loading...'}
                  </h3>
                </div>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setWeekOffset(prev => prev + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2">
                {weekOffset !== 0 && (
                  <Button variant="outline" size="sm" className="h-8" onClick={() => setWeekOffset(0)}>
                    This Week
                  </Button>
                )}
                {timesheet?.rows && timesheet.rows.length > 0 && (
                  <div className="text-sm text-muted-foreground ml-2">
                    Total: <span className="font-bold text-foreground">{timesheet.rows.reduce((sum, r) => sum + r.total, 0)}h</span>
                  </div>
                )}
              </div>
            </div>

            <Card className="border-border overflow-hidden">
              {loadingTimesheet ? (
                <div className="p-8 text-center text-muted-foreground">Loading timesheet...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground bg-card whitespace-nowrap w-[160px]">Assignee Name</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground bg-card whitespace-nowrap border-l border-border w-[160px]">Project Name</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground bg-card whitespace-nowrap border-l border-border w-[180px]">Task Name</th>
                        {timesheet?.dates?.map(date => {
                          const d = new Date(date + "T00:00:00");
                          const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                          return (
                            <th key={date} className={`text-center px-2 py-3 text-xs font-semibold text-muted-foreground whitespace-nowrap border-l border-border w-[110px] ${isWeekend ? 'bg-secondary/40' : 'bg-card'}`}>
                              {formatDateHeader(date)}
                            </th>
                          );
                        })}
                        <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground bg-card whitespace-nowrap border-l border-border w-[80px]">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!timesheet?.rows || timesheet.rows.length === 0 ? (
                        <tr>
                          <td colSpan={(timesheet?.dates?.length || 7) + 4} className="px-6 py-12 text-center text-muted-foreground">
                            <div className="flex flex-col items-center gap-2">
                              <CalendarDays className="h-8 w-8 text-muted-foreground/40" />
                              <p>No time logged for this week.</p>
                              <p className="text-xs">Use the arrows to navigate to previous weeks.</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        <>
                          {timesheet.rows.map((row, idx) => {
                            const prevRow = idx > 0 ? timesheet.rows[idx - 1] : null;
                            const showAssignee = !prevRow || prevRow.userId !== row.userId;
                            const isLastForUser = idx === timesheet.rows.length - 1 || timesheet.rows[idx + 1].userId !== row.userId;

                            return (
                              <tr
                                key={`${row.userId}-${row.taskId}-${idx}`}
                                className={`border-b hover:bg-secondary/10 transition-colors ${isLastForUser ? 'border-border' : 'border-border/30'}`}
                              >
                                <td className="px-4 py-2.5 text-sm">
                                  {showAssignee ? (
                                    <div className="flex items-center gap-2">
                                      <div className="h-6 w-6 rounded-full bg-primary/15 text-primary flex items-center justify-center font-semibold text-[10px] shrink-0">
                                        {row.userName.charAt(0).toUpperCase()}
                                      </div>
                                      <span className="font-medium text-foreground">{row.userName}</span>
                                    </div>
                                  ) : null}
                                </td>
                                <td className="px-4 py-2.5 text-sm text-muted-foreground border-l border-border/30 truncate max-w-[160px]">
                                  {row.projectName || '—'}
                                </td>
                                <td className="px-4 py-2.5 text-sm text-foreground border-l border-border/30 truncate max-w-[180px]">
                                  {row.taskTitle || '—'}
                                </td>
                                {timesheet.dates.map(date => {
                                  const hours = row.dailyHours[date] || 0;
                                  const d = new Date(date + "T00:00:00");
                                  const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                                  return (
                                    <td key={date} className={`px-2 py-2.5 text-center text-sm border-l border-border/30 ${isWeekend ? 'bg-secondary/20' : ''}`}>
                                      {hours > 0 ? (
                                        <span className={`font-medium tabular-nums ${hours >= 8 ? 'text-yellow-400' : 'text-foreground'}`}>
                                          {hours}
                                        </span>
                                      ) : (
                                        <span className="text-muted-foreground/20">-</span>
                                      )}
                                    </td>
                                  );
                                })}
                                <td className="px-4 py-2.5 text-center text-sm font-bold text-primary border-l border-border/30 tabular-nums">
                                  {row.total}
                                </td>
                              </tr>
                            );
                          })}
                          <tr className="bg-secondary/30 border-t-2 border-border">
                            <td colSpan={3} className="px-4 py-2.5 text-sm font-semibold text-foreground">
                              Total Hours
                            </td>
                            {timesheet.dates.map(date => {
                              const dayTotal = timesheet.rows.reduce((sum, r) => sum + (r.dailyHours[date] || 0), 0);
                              const d = new Date(date + "T00:00:00");
                              const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                              return (
                                <td key={date} className={`px-2 py-2.5 text-center text-sm border-l border-border/30 ${isWeekend ? 'bg-secondary/40' : ''}`}>
                                  {dayTotal > 0 ? (
                                    <span className="font-bold tabular-nums">{dayTotal}</span>
                                  ) : (
                                    <span className="text-muted-foreground/20">-</span>
                                  )}
                                </td>
                              );
                            })}
                            <td className="px-4 py-2.5 text-center text-sm font-bold text-primary border-l border-border/30 tabular-nums">
                              {timesheet.rows.reduce((sum, r) => sum + r.total, 0)}
                            </td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
