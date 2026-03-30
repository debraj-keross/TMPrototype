import React from "react";
import { useGetResourceUtilization } from "@workspace/api-client-react";
import { Users, TrendingUp } from "lucide-react";

export default function Resources() {
  const { data: resources, isLoading } = useGetResourceUtilization();

  if (isLoading) return <div className="p-8">Loading resources...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Resource Utilization</h1>
        <p className="text-muted-foreground mt-1">Monitor team capacity and actual workload across all projects.</p>
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50 border-b border-border/50">
              <tr>
                <th className="px-6 py-4 font-semibold">Team Member</th>
                <th className="px-6 py-4 font-semibold text-center">Capacity (Weekly)</th>
                <th className="px-6 py-4 font-semibold text-center">Assigned</th>
                <th className="px-6 py-4 font-semibold text-center">Actual Logged</th>
                <th className="px-6 py-4 font-semibold w-1/3">Utilization %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {resources?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                    No resource data available.
                  </td>
                </tr>
              ) : (
                resources?.map((res) => {
                  // Determine color based on utilization
                  let colorClass = "bg-success";
                  if (res.utilizationPercentage > 110) colorClass = "bg-destructive";
                  else if (res.utilizationPercentage > 90) colorClass = "bg-warning";
                  else if (res.utilizationPercentage < 50) colorClass = "bg-muted-foreground";

                  return (
                    <React.Fragment key={res.userId}>
                      <tr className="hover:bg-secondary/30 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                              {res.userName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-foreground">{res.userName}</p>
                              <p className="text-xs text-muted-foreground">{res.role?.replace('_', ' ').toUpperCase()}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center font-medium">{res.availableHours}h</td>
                        <td className="px-6 py-4 text-center font-medium">{res.assignedHours}h</td>
                        <td className="px-6 py-4 text-center font-medium">{res.actualHours}h</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-2.5 bg-secondary rounded-full overflow-hidden">
                              <div 
                                className={`h-full ${colorClass} transition-all duration-1000`} 
                                style={{ width: `${Math.min(res.utilizationPercentage, 100)}%` }}
                              />
                            </div>
                            <span className="font-bold w-12 text-right">{Math.round(res.utilizationPercentage)}%</span>
                          </div>
                        </td>
                      </tr>
                      {/* Project Breakdown Sub-row */}
                      {res.projects && res.projects.length > 0 && (
                        <tr className="bg-slate-50/30 dark:bg-slate-900/10 border-t-0 hidden group-hover:table-row">
                          <td colSpan={5} className="px-6 pb-4 pt-1">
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
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
