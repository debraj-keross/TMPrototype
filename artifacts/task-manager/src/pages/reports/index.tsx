import React from "react";
import { Link } from "wouter";
import { useGetProjectStatusReport } from "@workspace/api-client-react";
import { BadgeCustom } from "@/components/ui/badge-custom";
import { formatDate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileBarChart2, ChevronRight } from "lucide-react";

export default function Reports() {
  const { data: reports, isLoading } = useGetProjectStatusReport();

  if (isLoading) return <div className="p-8 text-muted-foreground">Loading reports...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Project Status Reports</h1>
        <p className="text-muted-foreground mt-1">Detailed performance and variance analysis. Click a project to view its full status report.</p>
      </div>

      <Card className="border-border overflow-hidden">
        <div className="p-4 border-b border-border bg-secondary/30 flex items-center gap-2">
          <FileBarChart2 className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Executive Summary Table</h3>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground">Project Name</TableHead>
              <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground">Status</TableHead>
              <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground text-center">Progress</TableHead>
              <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground text-center">Tasks (Done/Total)</TableHead>
              <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground text-right">Est. Hours</TableHead>
              <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground text-right">Act. Hours</TableHead>
              <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground text-right">Variance</TableHead>
              <TableHead className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground">Timeline</TableHead>
              <TableHead className="px-6 py-4 w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="px-6 py-8 text-center text-muted-foreground">
                  No project reports available.
                </TableCell>
              </TableRow>
            ) : (
              reports?.map((report) => (
                <TableRow key={report.projectId} className="cursor-pointer group">
                  <TableCell className="px-6 py-4">
                    <Link href={`/reports/${report.projectId}`} className="block">
                      <span className="font-semibold text-foreground group-hover:text-primary transition-colors">{report.projectName}</span>
                    </Link>
                  </TableCell>
                  <TableCell className="px-6 py-4">
                    <BadgeCustom variant="status" value={report.status} />
                  </TableCell>
                  <TableCell className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-success" 
                          style={{ width: `${report.completionPercentage}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold w-8 text-right">{report.completionPercentage}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-6 py-4 text-center">
                    <span className="font-medium">{report.completedTasks}</span> / <span className="text-muted-foreground">{report.totalTasks}</span>
                  </TableCell>
                  <TableCell className="px-6 py-4 text-right text-muted-foreground">{report.estimatedHours}h</TableCell>
                  <TableCell className="px-6 py-4 text-right font-medium">{report.actualHours}h</TableCell>
                  <TableCell className="px-6 py-4 text-right">
                    <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-bold ${report.variance > 0 ? 'bg-destructive/10 text-destructive' : report.variance < 0 ? 'bg-success/10 text-success' : 'bg-secondary text-muted-foreground'}`}>
                      {report.variance > 0 ? '+' : ''}{report.variance}h
                    </span>
                  </TableCell>
                  <TableCell className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                    {formatDate(report.startDate)} <br/>to {formatDate(report.endDate)}
                  </TableCell>
                  <TableCell className="px-6 py-4">
                    <Link href={`/reports/${report.projectId}`}>
                      <div className="h-7 w-7 rounded-full bg-background border border-border flex items-center justify-center group-hover:border-primary group-hover:bg-primary/5 transition-all">
                        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                      </div>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
