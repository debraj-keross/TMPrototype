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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

  const [expandedEpics, setExpandedEpics] = useState<Record<number, boolean>>({});
  const [expandedSprints, setExpandedSprints] = useState<Record<number, boolean>>({});

  const [epicModalOpen, setEpicModalOpen] = useState(false);
  const [sprintModal, setSprintModal] = useState<{isOpen: boolean, epicId: number | null}>({isOpen: false, epicId: null});
  const [taskModal, setTaskModal] = useState<{isOpen: boolean, sprintId: number | null}>({isOpen: false, sprintId: null});

  const [epicForm, setEpicForm] = useState({ name: "", description: "" });
  const [sprintForm, setSprintForm] = useState({ name: "", startDate: "", endDate: "" });
  const [taskForm, setTaskForm] = useState({ title: "", description: "", estimatedHours: 0, priority: "medium" as any });

  const toggleEpic = (id: number) => setExpandedEpics(prev => ({...prev, [id]: !prev[id]}));
  const toggleSprint = (id: number) => setExpandedSprints(prev => ({...prev, [id]: !prev[id]}));

  if (isLoading) return <div className="p-8 text-muted-foreground">Loading project details...</div>;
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
      <Card className="border-border">
        <CardContent className="p-6 md:p-8">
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

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-border pt-6">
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
        </CardContent>
      </Card>

      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-display font-bold">Project Hierarchy</h2>
        <Button variant="secondary" onClick={() => setEpicModalOpen(true)}>
          <Plus className="h-4 w-4 mr-1.5" />
          Add Epic
        </Button>
      </div>

      <div className="space-y-4">
        {project.epics.length === 0 ? (
          <Card className="border-dashed border-border">
            <CardContent className="p-8 text-center text-muted-foreground">
              No epics created yet. Start by breaking down your project into epics.
            </CardContent>
          </Card>
        ) : (
          project.epics.map(epic => (
            <Card key={epic.id} className="border-border overflow-hidden">
              <div 
                className="p-4 flex items-center justify-between cursor-pointer hover:bg-secondary/30 transition-colors"
                onClick={() => toggleEpic(epic.id)}
              >
                <div className="flex items-center gap-3">
                  {expandedEpics[epic.id] ? <ChevronDown className="h-5 w-5 text-muted-foreground" /> : <ChevronRight className="h-5 w-5 text-muted-foreground" />}
                  <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <Target className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{epic.name}</h3>
                    {epic.description && <p className="text-sm text-muted-foreground">{epic.description}</p>}
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={(e) => { e.stopPropagation(); setSprintModal({isOpen: true, epicId: epic.id}); }}
                >
                  <Plus className="h-3 w-3 mr-1" /> Sprint
                </Button>
              </div>

              {expandedEpics[epic.id] && (
                <div className="border-t border-border bg-secondary/10 p-4 space-y-4">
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
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-primary"
                            onClick={(e) => { e.stopPropagation(); setTaskModal({isOpen: true, sprintId: sprint.id}); }}
                          >
                            <Plus className="h-3 w-3 mr-1" /> Task
                          </Button>
                        </div>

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
            </Card>
          ))
        )}
      </div>

      <Dialog open={epicModalOpen} onOpenChange={setEpicModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add Epic</DialogTitle>
            <DialogDescription>Create a new epic for this project.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateEpic} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="epic-name">Epic Name</Label>
              <Input id="epic-name" required type="text" value={epicForm.name} onChange={e => setEpicForm({...epicForm, name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="epic-desc">Description</Label>
              <Textarea id="epic-desc" value={epicForm.description} onChange={e => setEpicForm({...epicForm, description: e.target.value})} />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEpicModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createEpicMutation.isPending}>{createEpicMutation.isPending ? "Adding..." : "Add Epic"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={sprintModal.isOpen} onOpenChange={(open) => { if(!open) setSprintModal({isOpen: false, epicId: null}); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add Sprint</DialogTitle>
            <DialogDescription>Create a new sprint within this epic.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSprint} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="sprint-name">Sprint Name</Label>
              <Input id="sprint-name" required type="text" value={sprintForm.name} onChange={e => setSprintForm({...sprintForm, name: e.target.value})} placeholder="e.g. Sprint 1" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sprint-start">Start Date</Label>
                <Input id="sprint-start" type="date" value={sprintForm.startDate} onChange={e => setSprintForm({...sprintForm, startDate: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sprint-end">End Date</Label>
                <Input id="sprint-end" type="date" value={sprintForm.endDate} onChange={e => setSprintForm({...sprintForm, endDate: e.target.value})} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setSprintModal({isOpen: false, epicId: null})}>Cancel</Button>
              <Button type="submit" disabled={createSprintMutation.isPending}>Add Sprint</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={taskModal.isOpen} onOpenChange={(open) => { if(!open) setTaskModal({isOpen: false, sprintId: null}); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add Task</DialogTitle>
            <DialogDescription>Create a new task within this sprint.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="task-title">Task Title</Label>
              <Input id="task-title" required type="text" value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="task-hours">Est. Hours</Label>
                <Input id="task-hours" type="number" min="0" value={taskForm.estimatedHours} onChange={e => setTaskForm({...taskForm, estimatedHours: Number(e.target.value)})} />
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={taskForm.priority} onValueChange={(val) => setTaskForm({...taskForm, priority: val as any})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setTaskModal({isOpen: false, sprintId: null})}>Cancel</Button>
              <Button type="submit" disabled={createTaskMutation.isPending}>Add Task</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
