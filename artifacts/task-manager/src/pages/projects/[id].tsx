import React, { useState } from "react";
import { useRoute } from "wouter";
import { 
  useGetProject, 
  useCreateEpic, 
  useCreateSprint, 
  useCreateTask 
} from "@workspace/api-client-react";
import { BadgeCustom } from "@/components/ui/badge-custom";
import { formatDate } from "@/lib/utils";
import { 
  ChevronDown, ChevronRight, Plus, Calendar, Clock, 
  Target, LayoutList, GripVertical 
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const projectId = parseInt(params?.id || "0");
  const queryClient = useQueryClient();

  const { data: project, isLoading, isError } = useGetProject(projectId);
  
  const createEpicMutation = useCreateEpic();
  const createSprintMutation = useCreateSprint();
  const createTaskMutation = useCreateTask();

  // Expanded states
  const [expandedEpics, setExpandedEpics] = useState<Record<number, boolean>>({});
  const [expandedSprints, setExpandedSprints] = useState<Record<number, boolean>>({});

  // Modal states
  const [epicModalOpen, setEpicModalOpen] = useState(false);
  const [sprintModal, setSprintModal] = useState<{isOpen: boolean, epicId: number | null}>({isOpen: false, epicId: null});
  const [taskModal, setTaskModal] = useState<{isOpen: boolean, sprintId: number | null}>({isOpen: false, sprintId: null});

  // Form states
  const [epicForm, setEpicForm] = useState({ name: "", description: "" });
  const [sprintForm, setSprintForm] = useState({ name: "", startDate: "", endDate: "" });
  const [taskForm, setTaskForm] = useState({ title: "", description: "", estimatedHours: 0, priority: "medium" as any });

  const toggleEpic = (id: number) => setExpandedEpics(prev => ({...prev, [id]: !prev[id]}));
  const toggleSprint = (id: number) => setExpandedSprints(prev => ({...prev, [id]: !prev[id]}));

  if (isLoading) return <div className="p-8">Loading project details...</div>;
  if (isError || !project) return <div className="p-8 text-destructive">Failed to load project.</div>;

  const handleCreateEpic = (e: React.FormEvent) => {
    e.preventDefault();
    createEpicMutation.mutate(
      { projectId, data: epicForm },
      { onSuccess: () => {
          setEpicModalOpen(false);
          setEpicForm({ name: "", description: "" });
          queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}`] });
        }
      }
    );
  };

  const handleCreateSprint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sprintModal.epicId) return;
    createSprintMutation.mutate(
      { epicId: sprintModal.epicId, data: sprintForm },
      { onSuccess: () => {
          setSprintModal({isOpen: false, epicId: null});
          setSprintForm({ name: "", startDate: "", endDate: "" });
          queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}`] });
        }
      }
    );
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskModal.sprintId) return;
    createTaskMutation.mutate(
      { sprintId: taskModal.sprintId, data: taskForm },
      { onSuccess: () => {
          setTaskModal({isOpen: false, sprintId: null});
          setTaskForm({ title: "", description: "", estimatedHours: 0, priority: "medium" });
          queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}`] });
        }
      }
    );
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Project Header */}
      <div className="bg-card border border-border shadow-sm rounded-2xl p-6 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-display font-bold text-foreground">{project.name}</h1>
              <BadgeCustom variant="status" value={project.status} />
            </div>
            <p className="text-muted-foreground">{project.description || "No description provided."}</p>
          </div>
          <div className="flex gap-4 text-sm font-medium bg-secondary/50 p-3 rounded-xl">
            <div className="flex items-center">
              <Calendar className="h-4 w-4 text-muted-foreground mr-2" />
              <span>{formatDate(project.startDate)} - {formatDate(project.endDate)}</span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-border/50 pt-6">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Completion</p>
            <p className="text-2xl font-bold text-success">{project.stats.completionPercentage}%</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-1">Tasks (Total / Done)</p>
            <p className="text-2xl font-bold">{project.stats.totalTasks} <span className="text-muted-foreground text-lg">/ {project.stats.completedTasks}</span></p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-1">Estimated Hours</p>
            <p className="text-2xl font-bold">{project.stats.estimatedHours}h</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-1">Actual Hours</p>
            <p className={`text-2xl font-bold ${project.stats.actualHours > project.stats.estimatedHours ? 'text-destructive' : 'text-primary'}`}>
              {project.stats.actualHours}h
            </p>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-display font-bold">Project Hierarchy</h2>
        <button 
          onClick={() => setEpicModalOpen(true)}
          className="flex items-center px-3 py-2 bg-secondary text-secondary-foreground font-medium rounded-lg hover:bg-secondary/80 transition-colors text-sm"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Add Epic
        </button>
      </div>

      {/* Epics List */}
      <div className="space-y-4">
        {project.epics.length === 0 ? (
          <div className="p-8 text-center bg-card border border-border border-dashed rounded-2xl text-muted-foreground">
            No epics created yet. Start by breaking down your project into epics.
          </div>
        ) : (
          project.epics.map(epic => (
            <div key={epic.id} className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
              <div 
                className="p-4 flex items-center justify-between cursor-pointer hover:bg-secondary/30 transition-colors"
                onClick={() => toggleEpic(epic.id)}
              >
                <div className="flex items-center gap-3">
                  {expandedEpics[epic.id] ? <ChevronDown className="h-5 w-5 text-muted-foreground" /> : <ChevronRight className="h-5 w-5 text-muted-foreground" />}
                  <div className="h-8 w-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 flex items-center justify-center">
                    <Target className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{epic.name}</h3>
                    {epic.description && <p className="text-sm text-muted-foreground">{epic.description}</p>}
                  </div>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); setSprintModal({isOpen: true, epicId: epic.id}); }}
                  className="px-3 py-1.5 text-xs font-medium bg-background border border-border hover:bg-secondary rounded-lg transition-colors flex items-center"
                >
                  <Plus className="h-3 w-3 mr-1" /> Sprint
                </button>
              </div>

              {/* Sprints */}
              {expandedEpics[epic.id] && (
                <div className="border-t border-border bg-slate-50/50 dark:bg-slate-900/20 p-4 space-y-4">
                  {epic.sprints.length === 0 ? (
                    <p className="text-sm text-muted-foreground pl-12 py-2">No sprints in this epic.</p>
                  ) : (
                    epic.sprints.map(sprint => (
                      <div key={sprint.id} className="ml-8 bg-background border border-border rounded-lg shadow-sm">
                        <div 
                          className="p-3 border-b border-border flex items-center justify-between cursor-pointer hover:bg-secondary/30"
                          onClick={() => toggleSprint(sprint.id)}
                        >
                          <div className="flex items-center gap-3">
                             {expandedSprints[sprint.id] ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                             <LayoutList className="h-4 w-4 text-primary" />
                             <span className="font-medium">{sprint.name}</span>
                             <span className="text-xs text-muted-foreground">({formatDate(sprint.startDate)} - {formatDate(sprint.endDate)})</span>
                          </div>
                          <button 
                            onClick={(e) => { e.stopPropagation(); setTaskModal({isOpen: true, sprintId: sprint.id}); }}
                            className="px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10 rounded transition-colors flex items-center"
                          >
                            <Plus className="h-3 w-3 mr-1" /> Task
                          </button>
                        </div>

                        {/* Tasks */}
                        {expandedSprints[sprint.id] && (
                          <div className="p-3 pl-8 space-y-2">
                            {sprint.tasks.length === 0 ? (
                              <p className="text-sm text-muted-foreground py-1">No tasks.</p>
                            ) : (
                              sprint.tasks.map(task => (
                                <div key={task.id} className="flex items-center justify-between p-2.5 bg-secondary/30 hover:bg-secondary/60 rounded-md border border-border/50 transition-colors group">
                                  <div className="flex items-center gap-3">
                                    <GripVertical className="h-4 w-4 text-muted-foreground opacity-50" />
                                    <div>
                                      <p className="text-sm font-medium">{task.title}</p>
                                      <div className="flex items-center gap-2 mt-1">
                                        <BadgeCustom variant="status" value={task.status} className="text-[10px] px-1.5 py-0" />
                                        <BadgeCustom variant="priority" value={task.priority} className="text-[10px] px-1.5 py-0" />
                                      </div>
                                    </div>
                                  </div>
                                  <div className="text-right text-xs">
                                    <div className="flex items-center text-muted-foreground mb-1">
                                      <Clock className="h-3 w-3 mr-1" />
                                      {task.actualHours}/{task.estimatedHours}h
                                    </div>
                                    {task.ownerName && <span className="text-foreground font-medium">{task.ownerName}</span>}
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Epic Modal */}
      {epicModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setEpicModalOpen(false)}></div>
          <div className="relative bg-card rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-border/50">
              <h2 className="text-xl font-display font-bold">Add Epic</h2>
            </div>
            <form onSubmit={handleCreateEpic} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Epic Name</label>
                <input required type="text" value={epicForm.name} onChange={e => setEpicForm({...epicForm, name: e.target.value})} className="w-full px-3 py-2 bg-background border border-border rounded-xl" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Description</label>
                <textarea value={epicForm.description} onChange={e => setEpicForm({...epicForm, description: e.target.value})} className="w-full px-3 py-2 bg-background border border-border rounded-xl" />
              </div>
              <div className="pt-4 flex justify-end gap-3 border-t border-border/50">
                <button type="button" onClick={() => setEpicModalOpen(false)} className="px-4 py-2 text-sm font-medium hover:bg-secondary rounded-xl">Cancel</button>
                <button type="submit" disabled={createEpicMutation.isPending} className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-xl">{createEpicMutation.isPending ? "Adding..." : "Add Epic"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sprint Modal */}
      {sprintModal.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSprintModal({isOpen: false, epicId: null})}></div>
          <div className="relative bg-card rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-border/50">
              <h2 className="text-xl font-display font-bold">Add Sprint</h2>
            </div>
            <form onSubmit={handleCreateSprint} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Sprint Name</label>
                <input required type="text" value={sprintForm.name} onChange={e => setSprintForm({...sprintForm, name: e.target.value})} className="w-full px-3 py-2 bg-background border border-border rounded-xl" placeholder="e.g. Sprint 1" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Start Date</label>
                  <input type="date" value={sprintForm.startDate} onChange={e => setSprintForm({...sprintForm, startDate: e.target.value})} className="w-full px-3 py-2 bg-background border border-border rounded-xl" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">End Date</label>
                  <input type="date" value={sprintForm.endDate} onChange={e => setSprintForm({...sprintForm, endDate: e.target.value})} className="w-full px-3 py-2 bg-background border border-border rounded-xl" />
                </div>
              </div>
              <div className="pt-4 flex justify-end gap-3 border-t border-border/50">
                <button type="button" onClick={() => setSprintModal({isOpen: false, epicId: null})} className="px-4 py-2 text-sm font-medium hover:bg-secondary rounded-xl">Cancel</button>
                <button type="submit" disabled={createSprintMutation.isPending} className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-xl">Add Sprint</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Modal */}
      {taskModal.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setTaskModal({isOpen: false, sprintId: null})}></div>
          <div className="relative bg-card rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-border/50">
              <h2 className="text-xl font-display font-bold">Add Task</h2>
            </div>
            <form onSubmit={handleCreateTask} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Task Title</label>
                <input required type="text" value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})} className="w-full px-3 py-2 bg-background border border-border rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Est. Hours</label>
                  <input type="number" min="0" value={taskForm.estimatedHours} onChange={e => setTaskForm({...taskForm, estimatedHours: Number(e.target.value)})} className="w-full px-3 py-2 bg-background border border-border rounded-xl" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Priority</label>
                  <select value={taskForm.priority} onChange={e => setTaskForm({...taskForm, priority: e.target.value as any})} className="w-full px-3 py-2 bg-background border border-border rounded-xl">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div className="pt-4 flex justify-end gap-3 border-t border-border/50">
                <button type="button" onClick={() => setTaskModal({isOpen: false, sprintId: null})} className="px-4 py-2 text-sm font-medium hover:bg-secondary rounded-xl">Cancel</button>
                <button type="submit" disabled={createTaskMutation.isPending} className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-xl">Add Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
