"use client";

import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Task, TaskPriority } from "@/lib/types/tasks";
import { TaskPriorityBadge } from "./TaskPriorityBadge";
import { TaskStatusSelect } from "./TaskStatusSelect";
import { TaskDueBadge } from "./TaskDueBadge";
import { GripVertical, ChevronRight, Link as LinkIcon } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface TaskItemProps {
  task: Task;
  onToggleStatus: (id: string) => void;
  onStatusChange: (id: string, status: Task["status"]) => void;
  onPriorityChange?: (id: string, priority: Task["priority"]) => void;
  sortable?: boolean;
  compact?: boolean;
}

export function TaskItem({
  task,
  onToggleStatus,
  onStatusChange,
  onPriorityChange,
  sortable = false,
  compact = false,
}: TaskItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: !sortable,
  });

  const style = sortable && transform
    ? {
        transform: CSS.Transform.toString(transform),
        transition,
      }
    : undefined;

  const handleCheckboxChange = (checked: boolean) => {
    onToggleStatus(task.id);
  };

  const handlePriorityClick = (priority: Task["priority"]) => {
    if (onPriorityChange) {
      onPriorityChange(task.id, priority);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center justify-between gap-2 px-3 py-2 rounded-lg border bg-card hover:shadow-sm transition-all group w-full",
        isDragging && "opacity-50 z-50",
        task.status === "done" && "opacity-60"
      )}
    >
      {/* Left side: Checkbox + Task name */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        {sortable && (
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </div>
        )}

        <Checkbox
          checked={task.status === "done"}
          onCheckedChange={handleCheckboxChange}
          onClick={(e) => e.stopPropagation()}
        />

        <div className="flex-1 min-w-0">
          <div
            className={cn(
              "font-medium truncate text-sm",
              task.status === "done" && "line-through"
            )}
          >
            {task.title}
          </div>
        </div>
      </div>

      {/* Right side: Priority badge */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
          <button className="focus:outline-none flex-shrink-0">
            <TaskPriorityBadge priority={task.priority} showLabel size="sm" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={() => handlePriorityClick("high")}
            className="gap-2"
          >
            <TaskPriorityBadge priority="high" showLabel size="sm" />
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handlePriorityClick("medium")}
            className="gap-2"
          >
            <TaskPriorityBadge priority="medium" showLabel size="sm" />
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handlePriorityClick("low")}
            className="gap-2"
          >
            <TaskPriorityBadge priority="low" showLabel size="sm" />
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
