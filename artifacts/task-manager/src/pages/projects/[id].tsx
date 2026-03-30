import React, { useState, useMemo } from "react";
import { useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  useGetProject,
  useCreateEpic,
  useCreateSprint,
  useCreateTask,
  useCreateSubtask,
  useUpdateEpic,
  useUpdateSprint,
  useUpdateTask,
  useUpdateSubtask,
  useDeleteEpic,
  useDeleteSprint,
  useDeleteTask,
  useDeleteSubtask,
  useListUsers,
} from "@workspace/api-client-react";
import { BadgeCustom } from "@/components/ui/badge-custom";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ChevronDown, ChevronRight, Plus, Calendar, Clock,
  Target, LayoutList, MoreHorizontal, Pencil, Trash2,
  Search, Filter, Bug, Zap, BookOpen, CheckSquare,
  Columns3, List, Play, Square, XCircle, CheckCircle2,
  User, Users, TrendingUp, BarChart3,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

type TaskType = "task" | "bug" | "story" | "improvement";
type TaskStatus = "todo" | "in_progress" | "done" | "blocked";
type TaskPriority = "low" | "medium" | "high" | "critical";
type SprintStatus = "planned" | "active" | "completed" | "cancelled";

const typeIcons: Record<TaskType, React.ReactNode> = {
  task: <CheckSquare className="h-3.5 w-3.5 text-blue-400" />,
  bug: <Bug className="h-3.5 w-3.5 text-red-400" />,
  story: <BookOpen className="h-3.5 w-3.5 text-green-400" />,
  improvement: <Zap className="h-3.5 w-3.5 text-yellow-400" />,
};

const sprintStatusConfig: Record<SprintStatus, { label: string; color: string; icon: React.ReactNode }> = {
  planned: { label: "Planned", color: "bg-slate-500/20 text-slate-300", icon: <Calendar className="h-3 w-3" /> },
  active: { label: "Active", color: "bg-blue-500/20 text-blue-300", icon: <Play className="h-3 w-3" /> },
  completed: { label: "Completed", color: "bg-green-500/20 text-green-300", icon: <CheckCircle2 className="h-3 w-3" /> },
  cancelled: { label: "Cancelled", color: "bg-red-500/20 text-red-300", icon: <XCircle className="h-3 w-3" /> },
};

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const projectId = parseInt(params?.id || "0");
  const queryClient = useQueryClient();

  const { data: project, isLoading, isError } = useGetProject(projectId);
  const { data: users } = useListUsers();

  const createEpicMutation = useCreateEpic();
  const createSprintMutation = useCreateSprint();
  const createTaskMutation = useCreateTask();
  const createSubtaskMutation = useCreateSubtask();
  const updateEpicMutation = useUpdateEpic();
  const updateSprintMutation = useUpdateSprint();
  const updateTaskMutation = useUpdateTask();
  const updateSubtaskMutation = useUpdateSubtask();
  const deleteEpicMutation = useDeleteEpic();
  const deleteSprintMutation = useDeleteSprint();
  const deleteTaskMutation = useDeleteTask();
  const deleteSubtaskMutation = useDeleteSubtask();

  const [expandedEpics, setExpandedEpics] = useState<Record<number, boolean>>({});
  const [expandedSprints, setExpandedSprints] = useState<Record<number, boolean>>({});
  const [expandedTasks, setExpandedTasks] = useState<Record<number, boolean>>({});

  const [activeView, setActiveView] = useState<"list" | "board" | "resources">("list");

  const { data: resourceData, isLoading: resourceLoading } = useQuery({
    queryKey: ["project-resource-utilization", projectId],
    queryFn: async () => {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/api/dashboard/resource-utilization/${projectId}`);
      if (!res.ok) throw new Error("Failed to fetch resource utilization");
      return res.json();
    },
    enabled: activeView === "resources" && projectId > 0,
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterPriority, setFilterPriority] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterSprintStatus, setFilterSprintStatus] = useState<string>("all");

  const [epicModalOpen, setEpicModalOpen] = useState(false);
  const [editEpicModal, setEditEpicModal] = useState<{ isOpen: boolean; epic: any | null }>({ isOpen: false, epic: null });
  const [sprintModal, setSprintModal] = useState<{ isOpen: boolean; epicId: number | null }>({ isOpen: false, epicId: null });
  const [editSprintModal, setEditSprintModal] = useState<{ isOpen: boolean; sprint: any | null }>({ isOpen: false, sprint: null });
  const [taskModal, setTaskModal] = useState<{ isOpen: boolean; sprintId: number | null }>({ isOpen: false, sprintId: null });
  const [editTaskModal, setEditTaskModal] = useState<{ isOpen: boolean; task: any | null }>({ isOpen: false, task: null });
  const [subtaskModal, setSubtaskModal] = useState<{ isOpen: boolean; taskId: number | null }>({ isOpen: false, taskId: null });
  const [editSubtaskModal, setEditSubtaskModal] = useState<{ isOpen: boolean; subtask: any | null }>({ isOpen: false, subtask: null });
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; type: string; id: number; name: string }>({ isOpen: false, type: "", id: 0, name: "" });

  const [epicForm, setEpicForm] = useState({ name: "", description: "", ownerId: undefined as number | undefined });
  const [sprintForm, setSprintForm] = useState({ name: "", status: "planned" as SprintStatus, startDate: "", endDate: "" });
  const [taskForm, setTaskForm] = useState({
    title: "", description: "", type: "task" as TaskType, status: "todo" as TaskStatus,
    priority: "medium" as TaskPriority, estimatedHours: 0, ownerId: undefined as number | undefined,
    startDate: "", endDate: "", plannedDuration: undefined as number | undefined,
  });
  const [subtaskForm, setSubtaskForm] = useState({
    title: "", type: "task" as TaskType, status: "todo" as TaskStatus,
    priority: "medium" as TaskPriority, estimatedHours: 0, ownerId: undefined as number | undefined,
    startDate: "", endDate: "",
  });

  const invalidateProject = () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}`] });
  const toggleEpic = (id: number) => setExpandedEpics(prev => ({ ...prev, [id]: !prev[id] }));
  const toggleSprint = (id: number) => setExpandedSprints(prev => ({ ...prev, [id]: !prev[id] }));
  const toggleTask = (id: number) => setExpandedTasks(prev => ({ ...prev, [id]: !prev[id] }));

  const allTasks = useMemo(() => {
    if (!project) return [];
    const tasks: any[] = [];
    project.epics?.forEach((epic: any) =>
      epic.sprints?.forEach((sprint: any) =>
        sprint.tasks?.forEach((task: any) => tasks.push({ ...task, epicName: epic.name, sprintName: sprint.name, sprintStatus: sprint.status }))
      )
    );
    return tasks;
  }, [project]);

  const filteredTasks = useMemo(() => {
    return allTasks.filter(t => {
      if (searchTerm && !t.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterStatus !== "all" && t.status !== filterStatus) return false;
      if (filterPriority !== "all" && t.priority !== filterPriority) return false;
      if (filterType !== "all" && t.type !== filterType) return false;
      return true;
    });
  }, [allTasks, searchTerm, filterStatus, filterPriority, filterType]);

  if (isLoading) return <div className="p-8 text-muted-foreground">Loading project details...</div>;
  if (isError || !project) return <div className="p-8 text-destructive">Failed to load project.</div>;

  const handleCreateEpic = (e: React.FormEvent) => {
    e.preventDefault();
    createEpicMutation.mutate(
      { projectId, data: { name: epicForm.name, description: epicForm.description, ownerId: epicForm.ownerId } },
      { onSuccess: () => { setEpicModalOpen(false); setEpicForm({ name: "", description: "", ownerId: undefined }); invalidateProject(); } }
    );
  };

  const handleEditEpic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEpicModal.epic) return;
    updateEpicMutation.mutate(
      { id: editEpicModal.epic.id, data: { name: epicForm.name, description: epicForm.description, ownerId: epicForm.ownerId || null } },
      { onSuccess: () => { setEditEpicModal({ isOpen: false, epic: null }); invalidateProject(); } }
    );
  };

  const handleCreateSprint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sprintModal.epicId) return;
    createSprintMutation.mutate(
      { epicId: sprintModal.epicId, data: { name: sprintForm.name, status: sprintForm.status, startDate: sprintForm.startDate || undefined, endDate: sprintForm.endDate || undefined } },
      { onSuccess: () => { setSprintModal({ isOpen: false, epicId: null }); setSprintForm({ name: "", status: "planned", startDate: "", endDate: "" }); invalidateProject(); } }
    );
  };

  const handleEditSprint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSprintModal.sprint) return;
    updateSprintMutation.mutate(
      { id: editSprintModal.sprint.id, data: { name: sprintForm.name, status: sprintForm.status, startDate: sprintForm.startDate || undefined, endDate: sprintForm.endDate || undefined } },
      { onSuccess: () => { setEditSprintModal({ isOpen: false, sprint: null }); invalidateProject(); } }
    );
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskModal.sprintId) return;
    createTaskMutation.mutate(
      { sprintId: taskModal.sprintId, data: { ...taskForm, ownerId: taskForm.ownerId || undefined, startDate: taskForm.startDate || undefined, endDate: taskForm.endDate || undefined, plannedDuration: taskForm.plannedDuration || undefined } },
      {
        onSuccess: () => {
          setTaskModal({ isOpen: false, sprintId: null });
          setTaskForm({ title: "", description: "", type: "task", status: "todo", priority: "medium", estimatedHours: 0, ownerId: undefined, startDate: "", endDate: "", plannedDuration: undefined });
          invalidateProject();
        }
      }
    );
  };

  const handleEditTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTaskModal.task) return;
    updateTaskMutation.mutate(
      { id: editTaskModal.task.id, data: { ...taskForm, ownerId: taskForm.ownerId || null, startDate: taskForm.startDate || undefined, endDate: taskForm.endDate || undefined, plannedDuration: taskForm.plannedDuration || undefined } },
      { onSuccess: () => { setEditTaskModal({ isOpen: false, task: null }); invalidateProject(); } }
    );
  };

  const handleCreateSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subtaskModal.taskId) return;
    createSubtaskMutation.mutate(
      { taskId: subtaskModal.taskId, data: { ...subtaskForm, ownerId: subtaskForm.ownerId || undefined, startDate: subtaskForm.startDate || undefined, endDate: subtaskForm.endDate || undefined } },
      {
        onSuccess: () => {
          setSubtaskModal({ isOpen: false, taskId: null });
          setSubtaskForm({ title: "", type: "task", status: "todo", priority: "medium", estimatedHours: 0, ownerId: undefined, startDate: "", endDate: "" });
          invalidateProject();
        }
      }
    );
  };

  const handleEditSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSubtaskModal.subtask) return;
    updateSubtaskMutation.mutate(
      { id: editSubtaskModal.subtask.id, data: { ...subtaskForm, ownerId: subtaskForm.ownerId || null, startDate: subtaskForm.startDate || undefined, endDate: subtaskForm.endDate || undefined } },
      { onSuccess: () => { setEditSubtaskModal({ isOpen: false, subtask: null }); invalidateProject(); } }
    );
  };

  const handleDelete = () => {
    const { type, id } = deleteDialog;
    const opts = { onSuccess: () => { setDeleteDialog({ isOpen: false, type: "", id: 0, name: "" }); invalidateProject(); } };
    if (type === "epic") deleteEpicMutation.mutate({ id }, opts);
    else if (type === "sprint") deleteSprintMutation.mutate({ id }, opts);
    else if (type === "task") deleteTaskMutation.mutate({ id }, opts);
    else if (type === "subtask") deleteSubtaskMutation.mutate({ id }, opts);
  };

  const handleSprintAction = (sprint: any, action: SprintStatus) => {
    updateSprintMutation.mutate(
      { id: sprint.id, data: { status: action } },
      { onSuccess: invalidateProject }
    );
  };

  const handleQuickStatusChange = (taskId: number, newStatus: TaskStatus) => {
    updateTaskMutation.mutate(
      { id: taskId, data: { status: newStatus } },
      { onSuccess: invalidateProject }
    );
  };

  const openEditEpic = (epic: any) => {
    setEpicForm({ name: epic.name, description: epic.description || "", ownerId: epic.ownerId || undefined });
    setEditEpicModal({ isOpen: true, epic });
  };

  const openEditSprint = (sprint: any) => {
    setSprintForm({ name: sprint.name, status: sprint.status || "planned", startDate: sprint.startDate || "", endDate: sprint.endDate || "" });
    setEditSprintModal({ isOpen: true, sprint });
  };

  const openEditTask = (task: any) => {
    setTaskForm({
      title: task.title, description: task.description || "", type: task.type || "task",
      status: task.status, priority: task.priority, estimatedHours: task.estimatedHours,
      ownerId: task.ownerId || undefined, startDate: task.startDate || "", endDate: task.endDate || "",
      plannedDuration: task.plannedDuration || undefined,
    });
    setEditTaskModal({ isOpen: true, task });
  };

  const openEditSubtask = (subtask: any) => {
    setSubtaskForm({
      title: subtask.title, type: subtask.type || "task", status: subtask.status,
      priority: subtask.priority || "medium", estimatedHours: subtask.estimatedHours,
      ownerId: subtask.ownerId || undefined, startDate: subtask.startDate || "", endDate: subtask.endDate || "",
    });
    setEditSubtaskModal({ isOpen: true, subtask });
  };

  const boardColumns: { key: TaskStatus; label: string; color: string }[] = [
    { key: "todo", label: "To Do", color: "border-slate-500/30" },
    { key: "in_progress", label: "In Progress", color: "border-blue-500/30" },
    { key: "done", label: "Done", color: "border-green-500/30" },
    { key: "blocked", label: "Blocked", color: "border-red-500/30" },
  ];

  const renderUserSelect = (value: number | undefined, onChange: (v: number | undefined) => void, id: string) => (
    <Select value={value?.toString() || "none"} onValueChange={(v) => onChange(v === "none" ? undefined : Number(v))}>
      <SelectTrigger id={id}><SelectValue placeholder="Unassigned" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="none">Unassigned</SelectItem>
        {(users || []).map((u: any) => (
          <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="space-y-6 pb-12">
      <Card className="border-border">
        <CardContent className="p-6">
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

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <Tabs value={activeView} onValueChange={(v) => setActiveView(v as any)} className="w-auto">
          <TabsList>
            <TabsTrigger value="list" className="gap-1.5"><List className="h-4 w-4" /> Task List</TabsTrigger>
            <TabsTrigger value="board" className="gap-1.5"><Columns3 className="h-4 w-4" /> Board</TabsTrigger>
            <TabsTrigger value="resources" className="gap-1.5"><Users className="h-4 w-4" /> Resource Utilisation</TabsTrigger>
          </TabsList>
        </Tabs>
        <Button variant="secondary" onClick={() => { setEpicForm({ name: "", description: "", ownerId: undefined }); setEpicModalOpen(true); }}>
          <Plus className="h-4 w-4 mr-1.5" /> Add Epic
        </Button>
      </div>

      {activeView !== "resources" && <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search tasks..." className="pl-9" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[140px]"><Filter className="h-3.5 w-3.5 mr-1.5" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="todo">To Do</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="done">Done</SelectItem>
            <SelectItem value="blocked">Blocked</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priority</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="task">Task</SelectItem>
            <SelectItem value="bug">Bug</SelectItem>
            <SelectItem value="story">Story</SelectItem>
            <SelectItem value="improvement">Improvement</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterSprintStatus} onValueChange={setFilterSprintStatus}>
          <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sprints</SelectItem>
            <SelectItem value="active">Active Sprints</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="planned">Planned</SelectItem>
          </SelectContent>
        </Select>
      </div>}

      {activeView === "list" && (
        <div className="space-y-4">
          {project.epics.length === 0 ? (
            <Card className="border-dashed border-border">
              <CardContent className="p-8 text-center text-muted-foreground">
                No epics created yet. Start by breaking down your project into epics.
              </CardContent>
            </Card>
          ) : (
            project.epics.map((epic: any) => (
              <Card key={epic.id} className="border-border overflow-hidden">
                <div className="p-4 flex items-center justify-between cursor-pointer hover:bg-secondary/30 transition-colors" onClick={() => toggleEpic(epic.id)}>
                  <div className="flex items-center gap-3">
                    {expandedEpics[epic.id] ? <ChevronDown className="h-5 w-5 text-muted-foreground" /> : <ChevronRight className="h-5 w-5 text-muted-foreground" />}
                    <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <Target className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{epic.name}</h3>
                      <div className="flex items-center gap-2">
                        {epic.description && <p className="text-sm text-muted-foreground">{epic.description}</p>}
                        {epic.ownerName && <span className="text-xs text-muted-foreground flex items-center gap-1"><User className="h-3 w-3" />{epic.ownerName}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">{epic.sprints?.length || 0} sprints</span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setSprintModal({ isOpen: true, epicId: epic.id }); }}><Plus className="h-4 w-4 mr-2" />Add Sprint</DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openEditEpic(epic); }}><Pencil className="h-4 w-4 mr-2" />Edit Epic</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" onClick={(e) => { e.stopPropagation(); setDeleteDialog({ isOpen: true, type: "epic", id: epic.id, name: epic.name }); }}><Trash2 className="h-4 w-4 mr-2" />Delete Epic</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {expandedEpics[epic.id] && (
                  <div className="border-t border-border bg-secondary/10 p-4 space-y-4">
                    {epic.sprints.length === 0 ? (
                      <p className="text-sm text-muted-foreground pl-12 py-2">No sprints in this epic.</p>
                    ) : (
                      epic.sprints
                        .filter((s: any) => filterSprintStatus === "all" || s.status === filterSprintStatus)
                        .map((sprint: any) => {
                          const sprintCfg = sprintStatusConfig[sprint.status as SprintStatus] || sprintStatusConfig.planned;
                          const sprintTasks = (sprint.tasks || []).filter((t: any) => {
                            if (searchTerm && !t.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
                            if (filterStatus !== "all" && t.status !== filterStatus) return false;
                            if (filterPriority !== "all" && t.priority !== filterPriority) return false;
                            if (filterType !== "all" && t.type !== filterType) return false;
                            return true;
                          });
                          return (
                            <div key={sprint.id} className="ml-8 bg-background border border-border rounded-lg shadow-sm">
                              <div className="p-3 border-b border-border flex items-center justify-between cursor-pointer hover:bg-secondary/30" onClick={() => toggleSprint(sprint.id)}>
                                <div className="flex items-center gap-3">
                                  {expandedSprints[sprint.id] ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                                  <LayoutList className="h-4 w-4 text-primary" />
                                  <span className="font-medium">{sprint.name}</span>
                                  <span className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${sprintCfg.color}`}>{sprintCfg.icon}{sprintCfg.label}</span>
                                  <span className="text-xs text-muted-foreground">({formatDate(sprint.startDate)} - {formatDate(sprint.endDate)})</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">{sprint.tasks?.length || 0} tasks</span>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                                      <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-3.5 w-3.5" /></Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem onClick={e => { e.stopPropagation(); setTaskModal({ isOpen: true, sprintId: sprint.id }); }}><Plus className="h-4 w-4 mr-2" />Add Task</DropdownMenuItem>
                                      <DropdownMenuItem onClick={e => { e.stopPropagation(); openEditSprint(sprint); }}><Pencil className="h-4 w-4 mr-2" />Edit Sprint</DropdownMenuItem>
                                      <DropdownMenuSeparator />
                                      {sprint.status !== "active" && <DropdownMenuItem onClick={e => { e.stopPropagation(); handleSprintAction(sprint, "active"); }}><Play className="h-4 w-4 mr-2" />Start Sprint</DropdownMenuItem>}
                                      {sprint.status === "active" && <DropdownMenuItem onClick={e => { e.stopPropagation(); handleSprintAction(sprint, "completed"); }}><CheckCircle2 className="h-4 w-4 mr-2" />Complete Sprint</DropdownMenuItem>}
                                      {sprint.status !== "cancelled" && <DropdownMenuItem onClick={e => { e.stopPropagation(); handleSprintAction(sprint, "cancelled"); }}><XCircle className="h-4 w-4 mr-2" />Cancel Sprint</DropdownMenuItem>}
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem className="text-destructive" onClick={e => { e.stopPropagation(); setDeleteDialog({ isOpen: true, type: "sprint", id: sprint.id, name: sprint.name }); }}><Trash2 className="h-4 w-4 mr-2" />Delete Sprint</DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                              </div>

                              {expandedSprints[sprint.id] && (
                                <div className="p-3 pl-6 space-y-2">
                                  {sprintTasks.length === 0 ? (
                                    <p className="text-sm text-muted-foreground py-1">No tasks{searchTerm || filterStatus !== "all" ? " matching filters" : ""}.</p>
                                  ) : (
                                    sprintTasks.map((task: any) => (
                                      <div key={task.id}>
                                        <div className="flex items-center justify-between p-2.5 bg-secondary/30 hover:bg-secondary/60 rounded-md border border-border/50 transition-colors group">
                                          <div className="flex items-center gap-3 flex-1 min-w-0">
                                            <button onClick={() => toggleTask(task.id)} className="text-muted-foreground hover:text-foreground">
                                              {(task.subtasks?.length > 0) ? (expandedTasks[task.id] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />) : <div className="w-4" />}
                                            </button>
                                            {typeIcons[task.type as TaskType] || typeIcons.task}
                                            <div className="flex-1 min-w-0">
                                              <p className="text-sm font-medium truncate">{task.title}</p>
                                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                                <BadgeCustom variant="status" value={task.status} className="text-[10px] px-1.5 py-0" />
                                                <BadgeCustom variant="priority" value={task.priority} className="text-[10px] px-1.5 py-0" />
                                                {task.startDate && <span className="text-[10px] text-muted-foreground flex items-center gap-0.5"><Calendar className="h-2.5 w-2.5" />{formatDate(task.startDate)}</span>}
                                              </div>
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-3">
                                            <div className="text-right text-xs">
                                              <div className="flex items-center text-muted-foreground mb-1">
                                                <Clock className="h-3 w-3 mr-1" />
                                                {task.actualHours}/{task.estimatedHours}h
                                              </div>
                                              {task.ownerName && <span className="text-foreground font-medium">{task.ownerName}</span>}
                                            </div>
                                            {task.subtasks?.length > 0 && <span className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">{task.subtasks.filter((s: any) => s.status === "done").length}/{task.subtasks.length}</span>}
                                            <DropdownMenu>
                                              <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                                              <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => setSubtaskModal({ isOpen: true, taskId: task.id })}><Plus className="h-4 w-4 mr-2" />Add Subtask</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => openEditTask(task)}><Pencil className="h-4 w-4 mr-2" />Edit Task</DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                {task.status !== "todo" && <DropdownMenuItem onClick={() => handleQuickStatusChange(task.id, "todo")}>Set To Do</DropdownMenuItem>}
                                                {task.status !== "in_progress" && <DropdownMenuItem onClick={() => handleQuickStatusChange(task.id, "in_progress")}>Set In Progress</DropdownMenuItem>}
                                                {task.status !== "done" && <DropdownMenuItem onClick={() => handleQuickStatusChange(task.id, "done")}>Set Done</DropdownMenuItem>}
                                                {task.status !== "blocked" && <DropdownMenuItem onClick={() => handleQuickStatusChange(task.id, "blocked")}>Set Blocked</DropdownMenuItem>}
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem className="text-destructive" onClick={() => setDeleteDialog({ isOpen: true, type: "task", id: task.id, name: task.title })}><Trash2 className="h-4 w-4 mr-2" />Delete Task</DropdownMenuItem>
                                              </DropdownMenuContent>
                                            </DropdownMenu>
                                          </div>
                                        </div>

                                        {expandedTasks[task.id] && task.subtasks?.length > 0 && (
                                          <div className="ml-10 mt-1 space-y-1">
                                            {task.subtasks.map((subtask: any) => (
                                              <div key={subtask.id} className="flex items-center justify-between p-2 bg-secondary/15 hover:bg-secondary/30 rounded border border-border/30 transition-colors group/sub">
                                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                                  <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
                                                  {typeIcons[subtask.type as TaskType] || typeIcons.task}
                                                  <span className="text-xs font-medium truncate">{subtask.title}</span>
                                                  <BadgeCustom variant="status" value={subtask.status} className="text-[9px] px-1 py-0" />
                                                  <BadgeCustom variant="priority" value={subtask.priority} className="text-[9px] px-1 py-0" />
                                                </div>
                                                <div className="flex items-center gap-2">
                                                  {subtask.ownerName && <span className="text-[10px] text-muted-foreground">{subtask.ownerName}</span>}
                                                  <span className="text-[10px] text-muted-foreground">{subtask.estimatedHours}h</span>
                                                  <DropdownMenu>
                                                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover/sub:opacity-100"><MoreHorizontal className="h-3 w-3" /></Button></DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                      <DropdownMenuItem onClick={() => openEditSubtask(subtask)}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
                                                      <DropdownMenuItem className="text-destructive" onClick={() => setDeleteDialog({ isOpen: true, type: "subtask", id: subtask.id, name: subtask.title })}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                  </DropdownMenu>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })
                    )}
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      )}

      {activeView === "board" && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {boardColumns.map(col => {
            const columnTasks = filteredTasks.filter(t => t.status === col.key);
            return (
              <div key={col.key} className={`bg-secondary/20 rounded-lg border-t-2 ${col.color} min-h-[400px]`}>
                <div className="p-3 border-b border-border">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm">{col.label}</h3>
                    <span className="text-xs bg-secondary px-2 py-0.5 rounded-full">{columnTasks.length}</span>
                  </div>
                </div>
                <div className="p-2 space-y-2">
                  {columnTasks.map(task => (
                    <Card key={task.id} className="border-border hover:border-primary/30 transition-colors cursor-pointer group" onClick={() => openEditTask(task)}>
                      <CardContent className="p-3">
                        <div className="flex items-start gap-2 mb-2">
                          {typeIcons[task.type as TaskType] || typeIcons.task}
                          <p className="text-sm font-medium flex-1 leading-tight">{task.title}</p>
                        </div>
                        <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                          <BadgeCustom variant="priority" value={task.priority} className="text-[9px] px-1 py-0" />
                          <span className="text-[9px] text-muted-foreground">{task.epicName}</span>
                          <span className="text-[9px] text-muted-foreground">→ {task.sprintName}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Clock className="h-2.5 w-2.5" />{task.actualHours}/{task.estimatedHours}h
                          </div>
                          {task.ownerName && (
                            <div className="flex items-center gap-1 text-[10px]">
                              <div className="h-5 w-5 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[8px] font-bold">{task.ownerName.charAt(0)}</div>
                            </div>
                          )}
                        </div>
                        {task.subtasks?.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-border/50">
                            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                              <CheckSquare className="h-2.5 w-2.5" /> {task.subtasks.filter((s: any) => s.status === "done").length}/{task.subtasks.length} subtasks
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                  {columnTasks.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-8">No tasks</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeView === "resources" && (
        <div className="space-y-6">
          {resourceLoading ? (
            <div className="text-muted-foreground py-8 text-center">Loading resource data...</div>
          ) : !resourceData || resourceData.length === 0 ? (
            <Card className="border-dashed border-border">
              <CardContent className="p-8 text-center text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-3 opacity-40" />
                <p className="text-lg font-medium">No resource data available</p>
                <p className="text-sm mt-1">Assign tasks to team members to see their utilization in this project.</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(() => {
                  const totalAssigned = resourceData.reduce((s: number, r: any) => s + r.assignedHours, 0);
                  const totalActual = resourceData.reduce((s: number, r: any) => s + r.actualHours, 0);
                  const totalTasks = resourceData.reduce((s: number, r: any) => s + r.totalTasks, 0);
                  const totalDone = resourceData.reduce((s: number, r: any) => s + r.doneTasks, 0);
                  const avgUtil = resourceData.length > 0 ? Math.round(resourceData.reduce((s: number, r: any) => s + r.utilizationPercentage, 0) / resourceData.length) : 0;
                  return (
                    <>
                      <Card className="border-border">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center"><Users className="h-5 w-5" /></div>
                            <div>
                              <p className="text-sm text-muted-foreground">Team Members</p>
                              <p className="text-2xl font-bold">{resourceData.length}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="border-border">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-green-500/10 text-green-400 flex items-center justify-center"><Clock className="h-5 w-5" /></div>
                            <div>
                              <p className="text-sm text-muted-foreground">Assigned / Actual</p>
                              <p className="text-2xl font-bold">{totalAssigned}h <span className="text-base text-muted-foreground font-normal">/ {totalActual}h</span></p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="border-border">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center"><BarChart3 className="h-5 w-5" /></div>
                            <div>
                              <p className="text-sm text-muted-foreground">Avg Utilization</p>
                              <p className="text-2xl font-bold">{avgUtil}%</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="border-border">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-yellow-500/10 text-yellow-400 flex items-center justify-center"><CheckSquare className="h-5 w-5" /></div>
                            <div>
                              <p className="text-sm text-muted-foreground">Tasks Completed</p>
                              <p className="text-2xl font-bold">{totalDone} <span className="text-base text-muted-foreground font-normal">/ {totalTasks}</span></p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </>
                  );
                })()}
              </div>

              <Card className="border-border">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-secondary/50 border-b border-border">
                        <th className="px-6 py-4 text-left font-semibold text-xs uppercase text-muted-foreground">Team Member</th>
                        <th className="px-4 py-4 text-center font-semibold text-xs uppercase text-muted-foreground">Tasks</th>
                        <th className="px-4 py-4 text-center font-semibold text-xs uppercase text-muted-foreground">Status Breakdown</th>
                        <th className="px-4 py-4 text-center font-semibold text-xs uppercase text-muted-foreground">Assigned</th>
                        <th className="px-4 py-4 text-center font-semibold text-xs uppercase text-muted-foreground">Actual</th>
                        <th className="px-6 py-4 font-semibold text-xs uppercase text-muted-foreground w-[220px]">Utilization</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resourceData.map((res: any) => {
                        let colorClass = "bg-green-500";
                        if (res.utilizationPercentage > 110) colorClass = "bg-red-500";
                        else if (res.utilizationPercentage > 90) colorClass = "bg-yellow-500";
                        else if (res.utilizationPercentage < 50) colorClass = "bg-slate-500";

                        return (
                          <React.Fragment key={res.userId}>
                            <tr className="group border-b border-border/50 hover:bg-secondary/20 transition-colors">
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
                              <td className="px-4 py-4 text-center">
                                <span className="font-bold text-lg">{res.totalTasks}</span>
                                {res.totalSubtasks > 0 && <span className="text-xs text-muted-foreground block">+{res.totalSubtasks} subtasks</span>}
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex items-center justify-center gap-1.5">
                                  {res.doneTasks > 0 && <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-green-500/15 text-green-400">{res.doneTasks} done</span>}
                                  {res.inProgressTasks > 0 && <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400">{res.inProgressTasks} active</span>}
                                  {res.todoTasks > 0 && <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-slate-500/15 text-slate-400">{res.todoTasks} todo</span>}
                                  {res.blockedTasks > 0 && <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-red-500/15 text-red-400">{res.blockedTasks} blocked</span>}
                                </div>
                              </td>
                              <td className="px-4 py-4 text-center font-medium">{res.assignedHours}h</td>
                              <td className="px-4 py-4 text-center font-medium">{res.actualHours}h</td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex-1 h-2.5 bg-secondary rounded-full overflow-hidden">
                                    <div className={`h-full ${colorClass} transition-all duration-1000`} style={{ width: `${Math.min(res.utilizationPercentage, 100)}%` }} />
                                  </div>
                                  <span className="font-bold w-12 text-right">{Math.round(res.utilizationPercentage)}%</span>
                                </div>
                              </td>
                            </tr>
                            {res.epics && res.epics.length > 0 && (
                              <tr className="border-b border-border/30 hidden group-hover:table-row bg-secondary/10">
                                <td colSpan={6} className="px-6 pb-4 pt-1">
                                  <div className="pl-14 pr-4">
                                    <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center"><TrendingUp className="h-3 w-3 mr-1" /> Epic Breakdown</p>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                      {res.epics.map((ep: any) => (
                                        <div key={ep.epicId} className="text-xs bg-background border border-border p-2.5 rounded-lg">
                                          <div className="flex justify-between mb-1">
                                            <span className="truncate pr-2 font-medium">{ep.epicName}</span>
                                            <span className="shrink-0 text-muted-foreground">{ep.estimatedHours}h</span>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                                              <div className="h-full bg-primary transition-all" style={{ width: `${ep.totalTasks > 0 ? Math.round((ep.doneTasks / ep.totalTasks) * 100) : 0}%` }} />
                                            </div>
                                            <span className="text-muted-foreground">{ep.doneTasks}/{ep.totalTasks}</span>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      <Dialog open={epicModalOpen} onOpenChange={setEpicModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add Epic</DialogTitle>
            <DialogDescription>Create a new epic for this project.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateEpic} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="epic-name">Epic Name</Label>
              <Input id="epic-name" required value={epicForm.name} onChange={e => setEpicForm({ ...epicForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="epic-desc">Description</Label>
              <Textarea id="epic-desc" value={epicForm.description} onChange={e => setEpicForm({ ...epicForm, description: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="epic-owner">Owner</Label>
              {renderUserSelect(epicForm.ownerId, (v) => setEpicForm({ ...epicForm, ownerId: v }), "epic-owner")}
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEpicModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createEpicMutation.isPending}>{createEpicMutation.isPending ? "Adding..." : "Add Epic"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editEpicModal.isOpen} onOpenChange={(open) => { if (!open) setEditEpicModal({ isOpen: false, epic: null }); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Edit Epic</DialogTitle>
            <DialogDescription>Update epic details.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditEpic} className="space-y-4">
            <div className="space-y-2">
              <Label>Epic Name</Label>
              <Input required value={epicForm.name} onChange={e => setEpicForm({ ...epicForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={epicForm.description} onChange={e => setEpicForm({ ...epicForm, description: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Owner</Label>
              {renderUserSelect(epicForm.ownerId, (v) => setEpicForm({ ...epicForm, ownerId: v }), "edit-epic-owner")}
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditEpicModal({ isOpen: false, epic: null })}>Cancel</Button>
              <Button type="submit" disabled={updateEpicMutation.isPending}>Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={sprintModal.isOpen} onOpenChange={(open) => { if (!open) setSprintModal({ isOpen: false, epicId: null }); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add Sprint</DialogTitle>
            <DialogDescription>Create a new sprint within this epic.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSprint} className="space-y-4">
            <div className="space-y-2">
              <Label>Sprint Name</Label>
              <Input required value={sprintForm.name} onChange={e => setSprintForm({ ...sprintForm, name: e.target.value })} placeholder="e.g. Sprint 1" />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={sprintForm.status} onValueChange={(v) => setSprintForm({ ...sprintForm, status: v as SprintStatus })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input type="date" value={sprintForm.startDate} onChange={e => setSprintForm({ ...sprintForm, startDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input type="date" value={sprintForm.endDate} onChange={e => setSprintForm({ ...sprintForm, endDate: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setSprintModal({ isOpen: false, epicId: null })}>Cancel</Button>
              <Button type="submit" disabled={createSprintMutation.isPending}>Add Sprint</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editSprintModal.isOpen} onOpenChange={(open) => { if (!open) setEditSprintModal({ isOpen: false, sprint: null }); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Edit Sprint</DialogTitle>
            <DialogDescription>Update sprint details.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSprint} className="space-y-4">
            <div className="space-y-2">
              <Label>Sprint Name</Label>
              <Input required value={sprintForm.name} onChange={e => setSprintForm({ ...sprintForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={sprintForm.status} onValueChange={(v) => setSprintForm({ ...sprintForm, status: v as SprintStatus })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input type="date" value={sprintForm.startDate} onChange={e => setSprintForm({ ...sprintForm, startDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input type="date" value={sprintForm.endDate} onChange={e => setSprintForm({ ...sprintForm, endDate: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditSprintModal({ isOpen: false, sprint: null })}>Cancel</Button>
              <Button type="submit" disabled={updateSprintMutation.isPending}>Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={taskModal.isOpen} onOpenChange={(open) => { if (!open) setTaskModal({ isOpen: false, sprintId: null }); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add Task</DialogTitle>
            <DialogDescription>Create a new task within this sprint.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <div className="space-y-2">
              <Label>Task Title</Label>
              <Input required value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={taskForm.type} onValueChange={(v) => setTaskForm({ ...taskForm, type: v as TaskType })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="task">Task</SelectItem>
                    <SelectItem value="bug">Bug</SelectItem>
                    <SelectItem value="story">Story</SelectItem>
                    <SelectItem value="improvement">Improvement</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={taskForm.priority} onValueChange={(v) => setTaskForm({ ...taskForm, priority: v as TaskPriority })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={taskForm.status} onValueChange={(v) => setTaskForm({ ...taskForm, status: v as TaskStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                    <SelectItem value="blocked">Blocked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Assignee</Label>
              {renderUserSelect(taskForm.ownerId, (v) => setTaskForm({ ...taskForm, ownerId: v }), "task-owner")}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input type="date" value={taskForm.startDate} onChange={e => setTaskForm({ ...taskForm, startDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input type="date" value={taskForm.endDate} onChange={e => setTaskForm({ ...taskForm, endDate: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Est. Hours</Label>
                <Input type="number" min="0" step="0.5" value={taskForm.estimatedHours} onChange={e => setTaskForm({ ...taskForm, estimatedHours: Number(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>Planned Duration (days)</Label>
                <Input type="number" min="0" value={taskForm.plannedDuration || ""} onChange={e => setTaskForm({ ...taskForm, plannedDuration: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
          </form>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setTaskModal({ isOpen: false, sprintId: null })}>Cancel</Button>
            <Button onClick={handleCreateTask} disabled={createTaskMutation.isPending || !taskForm.title}>Add Task</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editTaskModal.isOpen} onOpenChange={(open) => { if (!open) setEditTaskModal({ isOpen: false, task: null }); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Edit Task</DialogTitle>
            <DialogDescription>Update task details.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditTask} className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <div className="space-y-2">
              <Label>Task Title</Label>
              <Input required value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={taskForm.type} onValueChange={(v) => setTaskForm({ ...taskForm, type: v as TaskType })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="task">Task</SelectItem>
                    <SelectItem value="bug">Bug</SelectItem>
                    <SelectItem value="story">Story</SelectItem>
                    <SelectItem value="improvement">Improvement</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={taskForm.priority} onValueChange={(v) => setTaskForm({ ...taskForm, priority: v as TaskPriority })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={taskForm.status} onValueChange={(v) => setTaskForm({ ...taskForm, status: v as TaskStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                    <SelectItem value="blocked">Blocked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Assignee</Label>
              {renderUserSelect(taskForm.ownerId, (v) => setTaskForm({ ...taskForm, ownerId: v }), "edit-task-owner")}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input type="date" value={taskForm.startDate} onChange={e => setTaskForm({ ...taskForm, startDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input type="date" value={taskForm.endDate} onChange={e => setTaskForm({ ...taskForm, endDate: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Est. Hours</Label>
                <Input type="number" min="0" step="0.5" value={taskForm.estimatedHours} onChange={e => setTaskForm({ ...taskForm, estimatedHours: Number(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>Planned Duration (days)</Label>
                <Input type="number" min="0" value={taskForm.plannedDuration || ""} onChange={e => setTaskForm({ ...taskForm, plannedDuration: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
          </form>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setEditTaskModal({ isOpen: false, task: null })}>Cancel</Button>
            <Button onClick={handleEditTask} disabled={updateTaskMutation.isPending}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={subtaskModal.isOpen} onOpenChange={(open) => { if (!open) setSubtaskModal({ isOpen: false, taskId: null }); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add Subtask</DialogTitle>
            <DialogDescription>Create a subtask within this task.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSubtask} className="space-y-4">
            <div className="space-y-2">
              <Label>Subtask Title</Label>
              <Input required value={subtaskForm.title} onChange={e => setSubtaskForm({ ...subtaskForm, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={subtaskForm.type} onValueChange={(v) => setSubtaskForm({ ...subtaskForm, type: v as TaskType })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="task">Task</SelectItem>
                    <SelectItem value="bug">Bug</SelectItem>
                    <SelectItem value="story">Story</SelectItem>
                    <SelectItem value="improvement">Improvement</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={subtaskForm.priority} onValueChange={(v) => setSubtaskForm({ ...subtaskForm, priority: v as TaskPriority })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={subtaskForm.status} onValueChange={(v) => setSubtaskForm({ ...subtaskForm, status: v as TaskStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                    <SelectItem value="blocked">Blocked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Assignee</Label>
              {renderUserSelect(subtaskForm.ownerId, (v) => setSubtaskForm({ ...subtaskForm, ownerId: v }), "subtask-owner")}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input type="date" value={subtaskForm.startDate} onChange={e => setSubtaskForm({ ...subtaskForm, startDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input type="date" value={subtaskForm.endDate} onChange={e => setSubtaskForm({ ...subtaskForm, endDate: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Est. Hours</Label>
              <Input type="number" min="0" step="0.5" value={subtaskForm.estimatedHours} onChange={e => setSubtaskForm({ ...subtaskForm, estimatedHours: Number(e.target.value) })} />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setSubtaskModal({ isOpen: false, taskId: null })}>Cancel</Button>
              <Button type="submit" disabled={createSubtaskMutation.isPending}>Add Subtask</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editSubtaskModal.isOpen} onOpenChange={(open) => { if (!open) setEditSubtaskModal({ isOpen: false, subtask: null }); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Edit Subtask</DialogTitle>
            <DialogDescription>Update subtask details.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubtask} className="space-y-4">
            <div className="space-y-2">
              <Label>Subtask Title</Label>
              <Input required value={subtaskForm.title} onChange={e => setSubtaskForm({ ...subtaskForm, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={subtaskForm.type} onValueChange={(v) => setSubtaskForm({ ...subtaskForm, type: v as TaskType })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="task">Task</SelectItem>
                    <SelectItem value="bug">Bug</SelectItem>
                    <SelectItem value="story">Story</SelectItem>
                    <SelectItem value="improvement">Improvement</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={subtaskForm.priority} onValueChange={(v) => setSubtaskForm({ ...subtaskForm, priority: v as TaskPriority })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={subtaskForm.status} onValueChange={(v) => setSubtaskForm({ ...subtaskForm, status: v as TaskStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                    <SelectItem value="blocked">Blocked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Assignee</Label>
              {renderUserSelect(subtaskForm.ownerId, (v) => setSubtaskForm({ ...subtaskForm, ownerId: v }), "edit-subtask-owner")}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input type="date" value={subtaskForm.startDate} onChange={e => setSubtaskForm({ ...subtaskForm, startDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input type="date" value={subtaskForm.endDate} onChange={e => setSubtaskForm({ ...subtaskForm, endDate: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Est. Hours</Label>
              <Input type="number" min="0" step="0.5" value={subtaskForm.estimatedHours} onChange={e => setSubtaskForm({ ...subtaskForm, estimatedHours: Number(e.target.value) })} />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditSubtaskModal({ isOpen: false, subtask: null })}>Cancel</Button>
              <Button type="submit" disabled={updateSubtaskMutation.isPending}>Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialog.isOpen} onOpenChange={(open) => { if (!open) setDeleteDialog({ isOpen: false, type: "", id: 0, name: "" }); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteDialog.type}?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteDialog.name}"? This action cannot be undone.
              {deleteDialog.type === "epic" && " All sprints, tasks, and subtasks within this epic will also be deleted."}
              {deleteDialog.type === "sprint" && " All tasks and subtasks within this sprint will also be deleted."}
              {deleteDialog.type === "task" && " All subtasks within this task will also be deleted."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
