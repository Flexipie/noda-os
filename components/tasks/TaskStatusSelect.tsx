import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus } from "@/lib/types/tasks";
import { Circle, PlayCircle, StopCircle, CheckCircle } from "lucide-react";

interface TaskStatusSelectProps {
  task: Task;
  onStatusChange: (status: TaskStatus) => void;
  compact?: boolean;
}

const statusConfig: Record<
  TaskStatus,
  { label: string; icon: typeof Circle; color: string }
> = {
  todo: {
    label: "To Do",
    icon: Circle,
    color: "text-muted-foreground",
  },
  in_progress: {
    label: "In Progress",
    icon: PlayCircle,
    color: "text-blue-500",
  },
  blocked: {
    label: "Blocked",
    icon: StopCircle,
    color: "text-orange-500",
  },
  done: {
    label: "Done",
    icon: CheckCircle,
    color: "text-green-500",
  },
};

export function TaskStatusSelect({
  task,
  onStatusChange,
  compact = false,
}: TaskStatusSelectProps) {
  const config = statusConfig[task.status];
  const Icon = config.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size={compact ? "sm" : "default"}
          className={cn("gap-2", compact && "h-7 px-2")}
        >
          <Icon className={cn("h-4 w-4", config.color)} />
          {!compact && <span className="text-sm">{config.label}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {Object.entries(statusConfig).map(([status, cfg]) => {
          const StatusIcon = cfg.icon;
          return (
            <DropdownMenuItem
              key={status}
              onClick={() => onStatusChange(status as TaskStatus)}
              className="gap-2"
            >
              <StatusIcon className={cn("h-4 w-4", cfg.color)} />
              <span>{cfg.label}</span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
