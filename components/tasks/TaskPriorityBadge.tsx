import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TaskPriority } from "@/lib/types/tasks";
import { ArrowUp, Minus, ArrowDown } from "lucide-react";

interface TaskPriorityBadgeProps {
  priority: TaskPriority;
  showLabel?: boolean;
  size?: "sm" | "md";
}

const priorityConfig: Record<
  TaskPriority,
  { label: string; color: string; icon: typeof ArrowUp }
> = {
  high: {
    label: "High",
    color: "text-white bg-red-500 border-red-600",
    icon: ArrowUp,
  },
  medium: {
    label: "Medium",
    color: "text-white bg-yellow-500 border-yellow-600",
    icon: Minus,
  },
  low: {
    label: "Low",
    color: "text-white bg-green-500 border-green-600",
    icon: ArrowDown,
  },
};

export function TaskPriorityBadge({
  priority,
  showLabel = false,
  size = "sm",
}: TaskPriorityBadgeProps) {
  const config = priorityConfig[priority];
  const Icon = config.icon;

  if (!showLabel) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-full",
          config.color,
          size === "sm" ? "w-5 h-5" : "w-6 h-6"
        )}
        title={`Priority: ${config.label}`}
      >
        <Icon className={size === "sm" ? "h-3 w-3" : "h-4 w-4"} />
      </div>
    );
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        "flex items-center gap-1",
        config.color,
        size === "sm" && "text-xs"
      )}
    >
      <Icon className={size === "sm" ? "h-3 w-3" : "h-4 w-4"} />
      {config.label}
    </Badge>
  );
}
