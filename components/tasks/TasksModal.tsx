"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TaskQuickInput } from "./TaskQuickInput";
import { TaskFilters, TaskViewType } from "./TaskFilters";
import { TaskItem } from "./TaskItem";
import { useStore } from "@/lib/store";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { Task } from "@/lib/types/tasks";
import { startOfToday, endOfWeek, isWithinInterval, startOfWeek } from "date-fns";
import { ScrollArea } from "@/components/ui/scroll-area";

export function TasksModal() {
  const {
    tasksModalOpen,
    toggleTasksModal,
    tasks,
    loadTasks,
    createTask,
    toggleTaskStatus,
    updateTaskStatus,
    updateTaskPriority,
    userId,
    setUserId,
  } = useStore();

  const [activeView, setActiveView] = useState<TaskViewType>("today");
  const [localTasks, setLocalTasks] = useState<Task[]>([]);

  // Initialize userId if not set
  useEffect(() => {
    if (!userId) {
      setUserId("local-user");
    }
  }, [userId, setUserId]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Load tasks when modal opens and userId is set
  useEffect(() => {
    if (tasksModalOpen && userId) {
      loadTasks();
    }
  }, [tasksModalOpen, userId, loadTasks]);

  // Filter tasks based on active view
  const filteredTasks = useMemo(() => {
    switch (activeView) {
      case "today":
        // Show all active tasks (not completed)
        return tasks.filter((task) => task.status !== "done");
      case "priority":
        return tasks
          .filter((task) => task.status !== "done")
          .sort((a, b) => {
            const priorityOrder = { high: 0, medium: 1, low: 2 };
            return priorityOrder[a.priority] - priorityOrder[b.priority];
          });
      case "completed":
        return tasks.filter((task) => task.status === "done");
      case "all":
      default:
        return tasks.filter((task) => task.status !== "done");
    }
  }, [tasks, activeView]);

  // Update local tasks when filtered tasks change
  useEffect(() => {
    setLocalTasks(filteredTasks);
  }, [filteredTasks]);

  // Calculate counts for each view
  const counts = useMemo(() => {
    return {
      today: tasks.filter((task) => task.status !== "done").length,
      priority: tasks.filter((task) => task.status !== "done" && task.priority === "high")
        .length,
      all: tasks.filter((task) => task.status !== "done").length,
      completed: tasks.filter((task) => task.status === "done").length,
    };
  }, [tasks]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setLocalTasks((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });

      // TODO: Persist new order to database via updateTask with new orderIndex
    }
  };

  const handlePriorityChange = async (id: string, priority: Task["priority"]) => {
    await updateTaskPriority(id, priority);
  };

  return (
    <Dialog open={tasksModalOpen} onOpenChange={toggleTasksModal}>
      <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Tasks</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 flex-1 min-h-0">
          {/* Quick input */}
          <TaskQuickInput onCreateTask={createTask} autoFocus />

          {/* View filters */}
          <TaskFilters
            activeView={activeView}
            onViewChange={setActiveView}
            counts={counts}
          />

          {/* Task list */}
          <ScrollArea className="flex-1">
            <div className="space-y-1 pr-4">
              {localTasks.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  {activeView === "completed"
                    ? "No completed tasks"
                    : "No tasks yet. Create one above!"}
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={localTasks.map((t) => t.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {localTasks.map((task) => (
                      <TaskItem
                        key={task.id}
                        task={task}
                        onToggleStatus={toggleTaskStatus}
                        onStatusChange={updateTaskStatus}
                        onPriorityChange={handlePriorityChange}
                        sortable={activeView !== "completed"}
                      />
                    ))}
                  </SortableContext>
                </DndContext>
              )}
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
