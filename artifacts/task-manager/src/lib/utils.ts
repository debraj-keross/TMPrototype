import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString?: string | null) {
  if (!dateString) return "N/A";
  try {
    return format(parseISO(dateString), "MMM d, yyyy");
  } catch (e) {
    return dateString;
  }
}

export function getStatusColor(status: string) {
  switch (status.toLowerCase()) {
    case 'completed':
    case 'done':
      return 'bg-success/15 text-success border-success/30';
    case 'in_progress':
      return 'bg-primary/15 text-primary border-primary/30';
    case 'delayed':
    case 'blocked':
      return 'bg-destructive/15 text-destructive border-destructive/30';
    case 'not_started':
    case 'todo':
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}

export function getPriorityColor(priority: string) {
  switch (priority.toLowerCase()) {
    case 'critical':
      return 'text-red-400 bg-red-500/15 border-red-500/30';
    case 'high':
      return 'text-destructive bg-destructive/10';
    case 'medium':
      return 'text-warning bg-warning/10';
    case 'low':
      return 'text-success bg-success/10';
    default:
      return 'text-muted-foreground bg-muted';
  }
}
