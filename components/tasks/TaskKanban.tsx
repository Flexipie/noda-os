"use client";

import { useMemo, useState } from "react";
import type { Task, TaskStatus } from "@/lib/types/tasks";
import { TaskItem } from "./TaskItem";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Circle, Clock, XCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface TaskKanbanProps {
  tasks: Task[];
  onToggleStatus: (id: string) => void;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onPriorityChange: (id: string, priority: Task["priority"]) => void;
}

const columns: Array<{
  status: TaskStatus;
  label: string;
  icon: typeof Circle;
  color: string;
}> = [
  {
    status: "todo",
    label: "To Do",
    icon: Circle,
    color: "text-gray-500",
  },
  {
    status: "in_progress",
    label: "In Progress",
    icon: Clock,
    color: "text-blue-500",
  },
  {
    status: "blocked",
    label: "Blocked",
    icon: XCircle,
    color: "text-red-500",
  },
  {
    status: "done",
    label: "Done",
    icon: CheckCircle2,
    color: "text-green-500",
  },
];

// Draggable task card for kanban
function KanbanTaskCard({
  task,
  onToggleStatus,
  onStatusChange,
  onPriorityChange,
}: {
  task: Task;
  onToggleStatus: (id: string) => void;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onPriorityChange: (id: string, priority: Task["priority"]) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: "task",
      task,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="touch-none"
    >
      <TaskItem
        task={task}
        onToggleStatus={onToggleStatus}
        onStatusChange={onStatusChange}
        onPriorityChange={onPriorityChange}
        sortable={false}
      />
    </div>
  );
}

// Droppable column
function DroppableColumn({
  status,
  label,
  icon: Icon,
  color,
  tasks,
  onToggleStatus,
  onStatusChange,
  onPriorityChange,
  isOver,
}: {
  status: TaskStatus;
  label: string;
  icon: typeof Circle;
  color: string;
  tasks: Task[];
  onToggleStatus: (id: string) => void;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onPriorityChange: (id: string, priority: Task["priority"]) => void;
  isOver: boolean;
}) {
  const { setNodeRef } = useSortable({
    id: status,
    data: {
      type: "column",
      status,
    },
  });

  return (
    <div className="flex flex-col min-h-0 flex-1">
      {/* Column header */}
      <div className="flex items-center gap-2 mb-3 px-2">
        <Icon className={cn("h-5 w-5", color)} />
        <h3 className="font-semibold text-sm">{label}</h3>
        <span className="text-xs text-muted-foreground ml-auto">
          {tasks.length}
        </span>
      </div>

      {/* Column content */}
      <Card
        ref={setNodeRef}
        className={cn(
          "flex-1 min-h-0 p-3 bg-muted/20 transition-colors",
          isOver && "ring-2 ring-primary bg-primary/5"
        )}
      >
        <ScrollArea className="h-full">
          <div className="space-y-2 pr-3 pb-2">
            {tasks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                No tasks
              </div>
            ) : (
              <SortableContext
                items={tasks.map((t) => t.id)}
                strategy={verticalListSortingStrategy}
              >
                {tasks.map((task) => (
                  <KanbanTaskCard
                    key={task.id}
                    task={task}
                    onToggleStatus={onToggleStatus}
                    onStatusChange={onStatusChange}
                    onPriorityChange={onPriorityChange}
                  />
                ))}
              </SortableContext>
            )}
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
}

export function TaskKanban({
  tasks,
  onToggleStatus,
  onStatusChange,
  onPriorityChange,
}: TaskKanbanProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor)
  );

  // Group tasks by status
  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      todo: [],
      in_progress: [],
      blocked: [],
      done: [],
    };

    tasks.forEach((task) => {
      grouped[task.status].push(task);
    });

    return grouped;
  }, [tasks]);

  const activeTask = useMemo(
    () => tasks.find((task) => task.id === activeId),
    [activeId, tasks]
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  function handleDragOver(event: DragOverEvent) {
    const { over } = event;
    setOverId(over?.id as string | null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over) {
      setActiveId(null);
      setOverId(null);
      return;
    }

    const activeTask = tasks.find((t) => t.id === active.id);
    if (!activeTask) {
      setActiveId(null);
      setOverId(null);
      return;
    }

    // Determine the target status
    let targetStatus: TaskStatus | null = null;

    // Check if dropped over a column
    if (columns.find((col) => col.status === over.id)) {
      targetStatus = over.id as TaskStatus;
    } else {
      // Dropped over a task, find which column it belongs to
      const overTask = tasks.find((t) => t.id === over.id);
      if (overTask) {
        targetStatus = overTask.status;
      }
    }

    if (targetStatus && activeTask.status !== targetStatus) {
      onStatusChange(activeTask.id, targetStatus);
    }

    setActiveId(null);
    setOverId(null);
  }

  function handleDragCancel() {
    setActiveId(null);
    setOverId(null);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 h-[calc(100vh-300px)]">
        <SortableContext items={columns.map((col) => col.status)}>
          {columns.map((column) => {
            const columnTasks = tasksByStatus[column.status];
            const isOver = overId === column.status;

            return (
              <DroppableColumn
                key={column.status}
                status={column.status}
                label={column.label}
                icon={column.icon}
                color={column.color}
                tasks={columnTasks}
                onToggleStatus={onToggleStatus}
                onStatusChange={onStatusChange}
                onPriorityChange={onPriorityChange}
                isOver={isOver}
              />
            );
          })}
        </SortableContext>
      </div>

      {/* Drag overlay for smooth dragging */}
      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div className="opacity-80 rotate-3 cursor-grabbing">
            <TaskItem
              task={activeTask}
              onToggleStatus={onToggleStatus}
              onStatusChange={onStatusChange}
              onPriorityChange={onPriorityChange}
              sortable={false}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
