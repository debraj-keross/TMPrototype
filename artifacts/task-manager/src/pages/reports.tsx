import React from "react";
import { useGetProjectStatusReport } from "@workspace/api-client-react";
import { BadgeCustom } from "@/components/ui/badge-custom";
import { formatDate } from "@/lib/utils";
import { FileBarChart2 } from "lucide-react";

export default function Reports() {
  const { data: reports, isLoading } = useGetProjectStatusReport();

  if (isLoading) return <div className="p-8">Loading reports...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Project Status Reports</h1>
        <p className="text-muted-foreground mt-1">Detailed performance and variance analysis.</p>
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-secondary/30 flex items-center gap-2">
           <FileBarChart2 className="h-5 w-5 text-primary" />
           <h3 className="font-semibold">Executive Summary Table</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-background border-b border-border/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Project Name</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-center">Progress</th>
                <th className="px-6 py-4 font-semibold text-center">Tasks (Done/Total)</th>
                <th className="px-6 py-4 font-semibold text-right">Est. Hours</th>
                <th className="px-6 py-4 font-semibold text-right">Act. Hours</th>
                <th className="px-6 py-4 font-semibold text-right">Variance</th>
                <th className="px-6 py-4 font-semibold">Timeline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {reports?.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-muted-foreground">
                    No project reports available.
                  </td>
                </tr>
              ) : (
                reports?.map((report) => (
                  <tr key={report.projectId} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4 font-semibold text-foreground">{report.projectName}</td>
                    <td className="px-6 py-4">
                      <BadgeCustom variant="status" value={report.status} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-success" 
                            style={{ width: `${report.completionPercentage}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold w-8 text-right">{report.completionPercentage}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-medium">{report.completedTasks}</span> / <span className="text-muted-foreground">{report.totalTasks}</span>
                    </td>
                    <td className="px-6 py-4 text-right text-muted-foreground">{report.estimatedHours}h</td>
                    <td className="px-6 py-4 text-right font-medium">{report.actualHours}h</td>
                    <td className="px-6 py-4 text-right">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-bold ${report.variance > 0 ? 'bg-destructive/10 text-destructive' : report.variance < 0 ? 'bg-success/10 text-success' : 'bg-secondary text-muted-foreground'}`}>
                        {report.variance > 0 ? '+' : ''}{report.variance}h
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(report.startDate)} <br/>to {formatDate(report.endDate)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
