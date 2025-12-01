"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  CalendarDays,
  ArrowUp,
  ListTodo,
  CheckCircle
} from "lucide-react";
import { cn } from "@/lib/utils";

export type TaskViewType = "today" | "priority" | "completed";

interface TaskFiltersProps {
  activeView: TaskViewType;
  onViewChange: (view: TaskViewType) => void;
  counts?: {
    today?: number;
    priority?: number;
    completed?: number;
  };
}

const viewConfig: Record<
  TaskViewType,
  { label: string; icon: typeof Calendar }
> = {
  today: {
    label: "Tasks",
    icon: ListTodo,
  },
  priority: {
    label: "By Priority",
    icon: ArrowUp,
  },
  completed: {
    label: "Completed",
    icon: CheckCircle,
  },
};

export function TaskFilters({
  activeView,
  onViewChange,
  counts,
}: TaskFiltersProps) {
  return (
    <Tabs value={activeView} onValueChange={(v) => onViewChange(v as TaskViewType)}>
      <TabsList className="grid w-full grid-cols-3 h-auto">
        {(Object.entries(viewConfig) as [TaskViewType, typeof viewConfig[TaskViewType]][]).map(
          ([view, config]) => {
            const Icon = config.icon;
            const count = counts?.[view];

            return (
              <TabsTrigger
                key={view}
                value={view}
                className="flex flex-col items-center gap-1 py-2 data-[state=active]:bg-accent"
              >
                <Icon className="h-4 w-4" />
                <span className="text-xs">{config.label}</span>
                {count !== undefined && count > 0 && (
                  <span
                    className={cn(
                      "text-xs font-medium px-1.5 py-0.5 rounded-full",
                      activeView === view
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {count}
                  </span>
                )}
              </TabsTrigger>
            );
          }
        )}
      </TabsList>
    </Tabs>
  );
}
