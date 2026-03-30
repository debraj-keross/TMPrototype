import React, { useState, useMemo } from "react";
import {
  useListStandaloneTasks,
  useCreateStandaloneTask,
  useUpdateTask,
  useDeleteTask,
  useListUsers,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { BadgeCustom } from "@/components/ui/badge-custom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Bug,
  BookOpen,
  Sparkles,
  CheckSquare,
  Trash2,
  ListTodo,
  ClipboardList,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

type TaskType = "task" | "bug" | "story" | "improvement";
type TaskStatus = "todo" | "in_progress" | "done" | "blocked";
type TaskPriority = "low" | "medium" | "high" | "critical";

const typeIcons: Record<TaskType, React.ReactNode> = {
  task: <CheckSquare className="h-4 w-4 text-blue-400" />,
  bug: <Bug className="h-4 w-4 text-red-400" />,
  story: <BookOpen className="h-4 w-4 text-green-400" />,
  improvement: <Sparkles className="h-4 w-4 text-purple-400" />,
};

const statusColors: Record<TaskStatus, string> = {
  todo: "blue",
  in_progress: "yellow",
  done: "green",
  blocked: "red",
};

const priorityColors: Record<TaskPriority, string> = {
  low: "blue",
  medium: "yellow",
  high: "orange",
  critical: "red",
};

const statusLabels: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
  blocked: "Blocked",
};

export default function MyTasks() {
  const { data: tasks, isLoading } = useListStandaloneTasks();
  const { data: users } = useListUsers();
  const createTask = useCreateStandaloneTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);

  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    type: "task",
    status: "todo",
    priority: "medium",
    estimatedHours: 0,
    ownerId: undefined as number | undefined,
  });

  const filteredTasks = useMemo(() => {
    if (!tasks) return [];
    return tasks.filter((t) => {
      if (searchTerm && !t.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterStatus !== "all" && t.status !== filterStatus) return false;
      if (filterPriority !== "all" && t.priority !== filterPriority) return false;
      if (filterType !== "all" && t.type !== filterType) return false;
      return true;
    });
  }, [tasks, searchTerm, filterStatus, filterPriority, filterType]);

  const stats = useMemo(() => {
    if (!tasks) return { total: 0, todo: 0, inProgress: 0, done: 0, blocked: 0 };
    return {
      total: tasks.length,
      todo: tasks.filter((t) => t.status === "todo").length,
      inProgress: tasks.filter((t) => t.status === "in_progress").length,
      done: tasks.filter((t) => t.status === "done").length,
      blocked: tasks.filter((t) => t.status === "blocked").length,
    };
  }, [tasks]);

  const handleCreateTask = async () => {
    if (!newTask.title.trim()) return;
    await createTask.mutateAsync({
      data: {
        title: newTask.title,
        description: newTask.description || undefined,
        type: newTask.type,
        status: newTask.status,
        priority: newTask.priority,
        estimatedHours: newTask.estimatedHours,
        ownerId: newTask.ownerId || undefined,
      },
    });
    queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
    setShowCreateDialog(false);
    setNewTask({ title: "", description: "", type: "task", status: "todo", priority: "medium", estimatedHours: 0, ownerId: undefined });
  };

  const handleUpdateStatus = async (taskId: number, status: string) => {
    await updateTask.mutateAsync({ id: taskId, data: { status } });
    queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
  };

  const handleDeleteTask = async (taskId: number) => {
    await deleteTask.mutateAsync({ id: taskId });
    queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
  };

  const handleSaveEdit = async () => {
    if (!editingTask) return;
    await updateTask.mutateAsync({
      id: editingTask.id,
      data: {
        title: editingTask.title,
        description: editingTask.description,
        type: editingTask.type,
        status: editingTask.status,
        priority: editingTask.priority,
        estimatedHours: editingTask.estimatedHours,
        ownerId: editingTask.ownerId ?? null,
      },
    });
    queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
    setEditingTask(null);
  };

  if (isLoading) return <div className="p-8 text-muted-foreground">Loading tasks...</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">My Tasks</h1>
          <p className="text-muted-foreground mt-1">Personal tasks not associated with any project.</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Add Task
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Task</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Title</Label>
                <Input value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} placeholder="Task title" />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} placeholder="Describe the task..." rows={3} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Type</Label>
                  <Select value={newTask.type} onValueChange={(v) => setNewTask({ ...newTask, type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="task">Task</SelectItem>
                      <SelectItem value="bug">Bug</SelectItem>
                      <SelectItem value="story">Story</SelectItem>
                      <SelectItem value="improvement">Improvement</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Priority</Label>
                  <Select value={newTask.priority} onValueChange={(v) => setNewTask({ ...newTask, priority: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Status</Label>
                  <Select value={newTask.status} onValueChange={(v) => setNewTask({ ...newTask, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todo">To Do</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="done">Done</SelectItem>
                      <SelectItem value="blocked">Blocked</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Estimated Hours</Label>
                  <Input type="number" min={0} step={0.5} value={newTask.estimatedHours} onChange={(e) => setNewTask({ ...newTask, estimatedHours: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div>
                <Label>Assignee</Label>
                <Select value={newTask.ownerId?.toString() || "none"} onValueChange={(v) => setNewTask({ ...newTask, ownerId: v === "none" ? undefined : parseInt(v) })}>
                  <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {users?.map((u) => (
                      <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={handleCreateTask} disabled={!newTask.title.trim()}>Create Task</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-medium">Total</p>
                <p className="text-2xl font-bold text-foreground">{stats.total}</p>
              </div>
              <ClipboardList className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-medium">To Do</p>
                <p className="text-2xl font-bold text-blue-400">{stats.todo}</p>
              </div>
              <ListTodo className="h-5 w-5 text-blue-400" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-medium">In Progress</p>
                <p className="text-2xl font-bold text-yellow-400">{stats.inProgress}</p>
              </div>
              <div className="h-5 w-5 rounded-full border-2 border-yellow-400 border-t-transparent animate-spin" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-medium">Done</p>
                <p className="text-2xl font-bold text-green-400">{stats.done}</p>
              </div>
              <CheckSquare className="h-5 w-5 text-green-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="todo">To Do</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="done">Done</SelectItem>
              <SelectItem value="blocked">Blocked</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterPriority} onValueChange={setFilterPriority}>
            <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="task">Task</SelectItem>
              <SelectItem value="bug">Bug</SelectItem>
              <SelectItem value="story">Story</SelectItem>
              <SelectItem value="improvement">Improvement</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        {filteredTasks.length === 0 ? (
          <Card className="border-dashed border-border">
            <CardContent className="p-8 text-center text-muted-foreground">
              {tasks?.length === 0 ? "No standalone tasks yet. Create one to get started." : "No tasks match your filters."}
            </CardContent>
          </Card>
        ) : (
          filteredTasks.map((task) => (
            <Card key={task.id} className="border-border hover:bg-secondary/20 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    {typeIcons[task.type as TaskType] || typeIcons.task}
                    <span className="font-medium truncate">{task.title}</span>
                    {task.description && (
                      <span className="text-xs text-muted-foreground truncate hidden sm:inline">— {task.description}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <BadgeCustom variant={statusColors[task.status as TaskStatus] as any} className="text-xs">
                      {statusLabels[task.status as TaskStatus] || task.status}
                    </BadgeCustom>
                    <BadgeCustom variant={priorityColors[task.priority as TaskPriority] as any} className="text-xs capitalize">
                      {task.priority}
                    </BadgeCustom>
                    {task.ownerName && (
                      <span className="text-xs text-muted-foreground hidden md:inline">{task.ownerName}</span>
                    )}
                    {task.estimatedHours > 0 && (
                      <span className="text-xs text-muted-foreground">{task.estimatedHours}h</span>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditingTask({ ...task })}>
                          Edit Task
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleUpdateStatus(task.id, "todo")}>
                          Set To Do
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleUpdateStatus(task.id, "in_progress")}>
                          Set In Progress
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleUpdateStatus(task.id, "done")}>
                          Set Done
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleUpdateStatus(task.id, "blocked")}>
                          Set Blocked
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteTask(task.id)}>
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={!!editingTask} onOpenChange={(open) => !open && setEditingTask(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          {editingTask && (
            <div className="space-y-4">
              <div>
                <Label>Title</Label>
                <Input value={editingTask.title} onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })} />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={editingTask.description || ""} onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })} rows={3} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Type</Label>
                  <Select value={editingTask.type} onValueChange={(v) => setEditingTask({ ...editingTask, type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="task">Task</SelectItem>
                      <SelectItem value="bug">Bug</SelectItem>
                      <SelectItem value="story">Story</SelectItem>
                      <SelectItem value="improvement">Improvement</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Priority</Label>
                  <Select value={editingTask.priority} onValueChange={(v) => setEditingTask({ ...editingTask, priority: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Status</Label>
                  <Select value={editingTask.status} onValueChange={(v) => setEditingTask({ ...editingTask, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todo">To Do</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="done">Done</SelectItem>
                      <SelectItem value="blocked">Blocked</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Estimated Hours</Label>
                  <Input type="number" min={0} step={0.5} value={editingTask.estimatedHours} onChange={(e) => setEditingTask({ ...editingTask, estimatedHours: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
              <div>
                <Label>Assignee</Label>
                <Select value={editingTask.ownerId?.toString() || "none"} onValueChange={(v) => setEditingTask({ ...editingTask, ownerId: v === "none" ? null : parseInt(v) })}>
                  <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {users?.map((u) => (
                      <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={handleSaveEdit} disabled={!editingTask.title?.trim()}>Save Changes</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
