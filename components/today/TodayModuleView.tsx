"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { HabitCard } from "@/components/habits/HabitCard";
import { TaskItem } from "@/components/tasks/TaskItem";
import { SortableNodeList } from "@/components/nodes/SortableNodeList";
import { Card } from "@/components/ui/card";
import { Calendar, CheckCircle2, ListTodo } from "lucide-react";
import { format } from "date-fns";

interface TodayModuleViewProps {
  folderId: string;
  children: any[];
}

export function TodayModuleView({ folderId, children }: TodayModuleViewProps) {
  const {
    habits,
    loadHabits,
    completeHabit,
    uncompleteHabit,
    tasks,
    loadTasks,
    toggleTaskStatus,
    updateTaskStatus,
    updateTaskPriority,
    userId,
    setUserId,
  } = useStore();

  useEffect(() => {
    if (!userId) {
      setUserId("local-user");
    }
  }, [userId, setUserId]);

  useEffect(() => {
    if (userId) {
      loadHabits();
      loadTasks();
    }
  }, [userId, loadHabits, loadTasks]);

  const habitsDueToday = habits.filter((h) => h.isDueToday);
  const completedHabits = habitsDueToday.filter((h) => h.isCompletedToday);

  const activeTasks = tasks.filter((t) => t.status !== "done");
  const completedTasks = tasks.filter((t) => t.status === "done");

  const handleComplete = async (habitId: string) => {
    await completeHabit(habitId);
  };

  const handleUncomplete = async (habitId: string) => {
    await uncompleteHabit(habitId);
  };

  return (
    <div className="space-y-6">
      {/* Today's Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-bold">
              {format(new Date(), "EEEE, MMMM d")}
            </h2>
          </div>
          <p className="text-muted-foreground">
            Your daily tasks and habits
          </p>
        </div>
      </div>

      {/* Progress Summary */}
      {habitsDueToday.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              <div>
                <div className="font-medium">Habits Progress</div>
                <div className="text-sm text-muted-foreground">
                  {completedHabits.length} of {habitsDueToday.length} completed
                </div>
              </div>
            </div>
            <div className="text-2xl font-bold">
              {habitsDueToday.length > 0
                ? Math.round((completedHabits.length / habitsDueToday.length) * 100)
                : 0}
              %
            </div>
          </div>
          <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{
                width: `${
                  habitsDueToday.length > 0
                    ? (completedHabits.length / habitsDueToday.length) * 100
                    : 0
                }%`,
              }}
            />
          </div>
        </Card>
      )}

      {/* Habits Due Today */}
      {habitsDueToday.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Today's Habits</h3>
          <div className="space-y-1">
            {habitsDueToday.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                onComplete={handleComplete}
                onUncomplete={handleUncomplete}
                compact
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {habitsDueToday.length === 0 && (
        <Card className="p-8 text-center">
          <CheckCircle2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No habits due today</h3>
          <p className="text-sm text-muted-foreground">
            Enjoy your day!
          </p>
        </Card>
      )}

      {/* Today's Tasks */}
      {activeTasks.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <ListTodo className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold">Active Tasks</h3>
            <span className="text-sm text-muted-foreground">
              ({activeTasks.length})
            </span>
          </div>
          <div className="space-y-1">
            {activeTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggleStatus={toggleTaskStatus}
                onStatusChange={updateTaskStatus}
                onPriorityChange={updateTaskPriority}
                compact
              />
            ))}
          </div>
        </div>
      )}

      {/* Files and Folders in Today */}
      {children.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Today's Files</h3>
          <SortableNodeList
            nodes={children}
            parentId={folderId}
            variant="minimalist"
            emptyMessage=""
          />
        </div>
      )}
    </div>
  );
}
