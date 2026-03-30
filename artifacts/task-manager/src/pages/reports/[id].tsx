import React, { useState } from "react";
import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BadgeCustom } from "@/components/ui/badge-custom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Info,
  Download,
  Search,
  FolderKanban,
  Clock,
  Target,
  BarChart3,
} from "lucide-react";

interface SprintDetail {
  id: number;
  name: string;
  epicName: string;
  startDate: string | null;
  endDate: string | null;
  totalTasks: number;
  completedTasks: number;
  progress: number;
  isOverdue: boolean;
  overdueDays: number;
}

interface ProjectStatusData {
  project: {
    id: number;
    name: string;
    description: string | null;
    status: string;
    startDate: string | null;
    endDate: string | null;
  };
  overallStatus: "on_time" | "slight_delay" | "delay";
  overallProgress: number;
  totalTasks: number;
  completedTasks: number;
  estimatedHours: number;
  actualHours: number;
  summaryMessages: string[];
  overdueSprints: SprintDetail[];
  currentWeekSprints: SprintDetail[];
  previousWeekSprints: SprintDetail[];
  upcomingWeekSprints: SprintDetail[];
  allSprints: SprintDetail[];
  dateRange: {
    currentWeek: { start: string; end: string };
    previousWeek: { start: string; end: string };
    upcomingWeek: { start: string; end: string };
  };
}

function StatusBadge({ status }: { status: "on_time" | "slight_delay" | "delay" }) {
  const config = {
    on_time: { label: "On Time", className: "bg-success/20 text-success border-success/30" },
    slight_delay: { label: "Slight Delay", className: "bg-warning/20 text-warning border-warning/30" },
    delay: { label: "Delay", className: "bg-destructive/20 text-destructive border-destructive/30" },
  };
  const c = config[status];
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${c.className}`}>
      {c.label}
    </span>
  );
}

function SprintTable({
  sprints,
  title,
  showProgress,
  showEndDate,
  searchable,
}: {
  sprints: SprintDetail[];
  title: string;
  showProgress?: boolean;
  showEndDate?: boolean;
  searchable?: boolean;
}) {
  const [search, setSearch] = useState("");
  const filtered = searchable
    ? sprints.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()))
    : sprints;

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
            {title}
            <Info className="h-3.5 w-3.5 text-muted-foreground" />
          </CardTitle>
          {searchable && (
            <div className="relative w-36">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-7 h-7 text-xs"
              />
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-xs font-semibold text-muted-foreground">Sprint Name</TableHead>
              {showProgress && (
                <TableHead className="text-xs font-semibold text-muted-foreground text-right">Progress</TableHead>
              )}
              {showEndDate && (
                <TableHead className="text-xs font-semibold text-muted-foreground text-right">Planned End Date</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-sm text-muted-foreground py-4">
                  No data available in table
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((sprint) => (
                <TableRow key={sprint.id}>
                  <TableCell className="text-sm text-primary font-medium">{sprint.name}</TableCell>
                  {showProgress && (
                    <TableCell className="text-sm text-right font-medium">
                      {sprint.progress.toFixed(2)} %
                    </TableCell>
                  )}
                  {showEndDate && (
                    <TableCell className="text-sm text-right text-muted-foreground">
                      {sprint.endDate ? formatDate(sprint.endDate) : "—"}
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export default function ReportDetail() {
  const [, params] = useRoute("/reports/:id");
  const projectId = parseInt(params?.id || "0");

  const { data, isLoading, isError } = useQuery<ProjectStatusData>({
    queryKey: [`/api/dashboard/project-status/${projectId}`],
    queryFn: async () => {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/api/dashboard/project-status/${projectId}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: projectId > 0,
  });

  const [overdueSearch, setOverdueSearch] = useState("");

  if (isLoading) {
    return <div className="p-8 text-muted-foreground">Loading project status report...</div>;
  }

  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Link href="/reports">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Reports
          </Button>
        </Link>
        <div className="p-8 text-center bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">
          Failed to load project status report.
        </div>
      </div>
    );
  }

  const { project, overallStatus, summaryMessages, overdueSprints, currentWeekSprints, previousWeekSprints, upcomingWeekSprints, dateRange } = data;

  const filteredOverdue = overdueSprints.filter((s) =>
    s.name.toLowerCase().includes(overdueSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-12">
      <Link href="/reports">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Reports
        </Button>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-display">Project Details</CardTitle>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Overall Status :</span>
                <StatusBadge status={overallStatus} />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <FolderKanban className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Project :</span>
              <span className="font-semibold">{project.name}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Start Date :</span>
              <span className="font-semibold">{project.startDate ? formatDate(project.startDate) : "Not set"}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">End Date :</span>
              <span className="font-semibold">{project.endDate ? formatDate(project.endDate) : "Not set"}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <BarChart3 className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Status :</span>
              <BadgeCustom variant="status" value={project.status} />
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Target className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Progress :</span>
              <span className="font-bold text-primary">{data.overallProgress}%</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Hours :</span>
              <span className="font-semibold">{data.actualHours}h / {data.estimatedHours}h</span>
            </div>

            <div className="flex items-center gap-4 pt-2 border-t border-border mt-3 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-success"></span>
                <span className="text-muted-foreground">On Time</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-warning"></span>
                <span className="text-muted-foreground">Slight Delay</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-destructive"></span>
                <span className="text-muted-foreground">Delay</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-display">Executive Summary Report</CardTitle>
              <span className="text-xs text-muted-foreground">
                From : {dateRange.previousWeek.start ? formatDate(dateRange.previousWeek.start) : ""} To : {dateRange.upcomingWeek.end ? formatDate(dateRange.upcomingWeek.end) : ""}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {summaryMessages.map((msg, i) => (
              <div key={i} className="flex items-start gap-3 text-sm">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>{msg}</span>
              </div>
            ))}
            <div className="flex items-start gap-3 text-sm">
              <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
              <span>
                {overdueSprints.length > 0
                  ? `${overdueSprints.length} sprint(s) have overdue tasks.`
                  : "No risk(s) are associated with the project."}
              </span>
            </div>
            <div className="flex items-start gap-3 text-sm">
              <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <span>
                {data.totalTasks - data.completedTasks > 0
                  ? `${data.totalTasks - data.completedTasks} task(s) remaining out of ${data.totalTasks} total.`
                  : "All tasks have been completed."}
              </span>
            </div>

            <div className="pt-4 border-t border-border mt-4">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-foreground">{data.totalTasks}</p>
                  <p className="text-xs text-muted-foreground">Total Tasks</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-success">{data.completedTasks}</p>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-warning">{data.totalTasks - data.completedTasks}</p>
                  <p className="text-xs text-muted-foreground">Remaining</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
              Overdue Tasks
              <Info className="h-3.5 w-3.5 text-muted-foreground" />
            </CardTitle>
            <div className="relative w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search..."
                value={overdueSearch}
                onChange={(e) => setOverdueSearch(e.target.value)}
                className="pl-8 h-8 text-xs"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-xs font-semibold text-muted-foreground">Sprint Name</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Planned Start Date</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Planned End Date</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground text-center">Overdue (in days)</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground text-right">Progress</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOverdue.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-6">
                    No data available in table
                  </TableCell>
                </TableRow>
              ) : (
                filteredOverdue.map((sprint) => (
                  <TableRow key={sprint.id}>
                    <TableCell className="text-sm text-primary font-medium">{sprint.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {sprint.startDate ? formatDate(sprint.startDate) : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {sprint.endDate ? formatDate(sprint.endDate) : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-destructive/10 text-destructive">
                        {sprint.overdueDays}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-20 h-2 bg-secondary rounded-full overflow-hidden">
                          <div className="h-full bg-warning" style={{ width: `${sprint.progress}%` }} />
                        </div>
                        <span className="text-xs font-bold w-12 text-right">{sprint.progress}%</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SprintTable
          title="Current Week"
          sprints={currentWeekSprints}
          showProgress
          searchable
        />
        <SprintTable
          title="Previous Week"
          sprints={previousWeekSprints}
          showProgress
          searchable
        />
        <SprintTable
          title="Upcoming Week"
          sprints={upcomingWeekSprints}
          showEndDate
          searchable
        />
      </div>
    </div>
  );
}
