import * as React from "react"
import { cn, getStatusColor, getPriorityColor } from "@/lib/utils"

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "status" | "priority" | "outline" | "default";
  value?: string;
}

export function BadgeCustom({ className, variant = "default", value = "", children, ...props }: BadgeProps) {
  
  let variantClass = "bg-primary/10 text-primary border-primary/20";
  
  if (variant === "status") {
    variantClass = getStatusColor(value);
  } else if (variant === "priority") {
    variantClass = getPriorityColor(value);
  } else if (variant === "outline") {
    variantClass = "bg-transparent border-border text-foreground";
  }

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
        variantClass,
        className
      )}
      {...props}
    >
      {children || value.replace('_', ' ').toUpperCase()}
    </div>
  )
}
