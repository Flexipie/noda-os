"use client";

import { useState, useEffect, useMemo } from "react";
import { TaskQuickInput } from "@/components/tasks/TaskQuickInput";
import { TaskFilters, TaskViewType } from "@/components/tasks/TaskFilters";
import { TaskItem } from "@/components/tasks/TaskItem";
import { TaskKanban } from "@/components/tasks/TaskKanban";
import { useStore } from "@/lib/store";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MainPane } from "@/components/layout/MainPane";
import { DndProvider } from "@/components/dnd/DndProvider";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { List, LayoutGrid } from "lucide-react";

export default function TasksPage() {
  const {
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
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");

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

  // Load tasks on mount
  useEffect(() => {
    if (userId) {
      loadTasks();
    }
  }, [userId, loadTasks]);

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
    <DndProvider>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          <TopBar />
          <MainPane>
            <div className="max-w-7xl mx-auto">
              {/* Header */}
              <div className="mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-bold mb-2">Tasks</h1>
                    <p className="text-muted-foreground">
                      Manage your tasks and stay organized
                    </p>
                  </div>

                  {/* View mode toggle */}
                  <div className="flex items-center gap-2 bg-muted rounded-lg p-1">
                    <Button
                      variant={viewMode === "list" ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("list")}
                      className="gap-2"
                    >
                      <List className="h-4 w-4" />
                      List
                    </Button>
                    <Button
                      variant={viewMode === "kanban" ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("kanban")}
                      className="gap-2"
                    >
                      <LayoutGrid className="h-4 w-4" />
                      Kanban
                    </Button>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="flex flex-col gap-6">
                {/* Quick input */}
                <TaskQuickInput onCreateTask={createTask} autoFocus={false} />

                {/* View filters - only show in list mode */}
                {viewMode === "list" && (
                  <TaskFilters
                    activeView={activeView}
                    onViewChange={setActiveView}
                    counts={counts}
                  />
                )}

                {/* List view */}
                {viewMode === "list" && (
                  <div className="space-y-2">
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
                )}

                {/* Kanban view */}
                {viewMode === "kanban" && (
                  <TaskKanban
                    tasks={tasks.filter((t) => !t.isArchived)}
                    onToggleStatus={toggleTaskStatus}
                    onStatusChange={updateTaskStatus}
                    onPriorityChange={handlePriorityChange}
                  />
                )}
              </div>
            </div>
          </MainPane>
        </div>
      </div>
    </DndProvider>
  );
}
