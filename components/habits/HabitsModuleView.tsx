"use client";

import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import { HabitCard } from "./HabitCard";
import { CreateHabitDialog } from "./CreateHabitDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, TrendingUp } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function HabitsModuleView() {
  const {
    habits,
    loadHabits,
    completeHabit,
    uncompleteHabit,
    deleteHabit,
    userId,
    setUserId,
  } = useStore();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  useEffect(() => {
    if (!userId) {
      setUserId("local-user");
    }
  }, [userId, setUserId]);

  useEffect(() => {
    if (userId) {
      loadHabits();
    }
  }, [userId, loadHabits]);

  const activeHabits = habits.filter((h) => h.isActive);
  const habitsDueToday = activeHabits.filter((h) => h.isDueToday);
  const completedToday = habitsDueToday.filter((h) => h.isCompletedToday);

  const handleComplete = async (habitId: string) => {
    await completeHabit(habitId);
  };

  const handleUncomplete = async (habitId: string) => {
    await uncompleteHabit(habitId);
  };

  const handleDelete = async (habitId: string) => {
    if (confirm("Are you sure you want to delete this habit?")) {
      await deleteHabit(habitId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Habits</h2>
          <p className="text-muted-foreground">
            Build consistency with daily routines
          </p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Habit
        </Button>
      </div>

      {/* Stats */}
      {habitsDueToday.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="text-sm text-muted-foreground">Due Today</div>
            <div className="text-2xl font-bold">{habitsDueToday.length}</div>
          </Card>
          <Card className="p-4">
            <div className="text-sm text-muted-foreground">Completed</div>
            <div className="text-2xl font-bold">{completedToday.length}</div>
          </Card>
          <Card className="p-4">
            <div className="text-sm text-muted-foreground">Completion Rate</div>
            <div className="text-2xl font-bold">
              {habitsDueToday.length > 0
                ? Math.round((completedToday.length / habitsDueToday.length) * 100)
                : 0}
              %
            </div>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">
            All Habits ({activeHabits.length})
          </TabsTrigger>
          <TabsTrigger value="today">
            Due Today ({habitsDueToday.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-3 mt-4">
          {activeHabits.length === 0 ? (
            <Card className="p-12 text-center">
              <div className="max-w-md mx-auto space-y-4">
                <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground" />
                <div>
                  <h3 className="text-lg font-semibold mb-2">No habits yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Create your first habit to start building consistency
                  </p>
                  <Button onClick={() => setCreateDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Habit
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            activeHabits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                onComplete={handleComplete}
                onUncomplete={handleUncomplete}
                onDelete={handleDelete}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="today" className="space-y-3 mt-4">
          {habitsDueToday.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">
                No habits due today. Enjoy your rest day! 🎉
              </p>
            </Card>
          ) : (
            habitsDueToday.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                onComplete={handleComplete}
                onUncomplete={handleUncomplete}
                onDelete={handleDelete}
              />
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Create Dialog */}
      <CreateHabitDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
      />
    </div>
  );
}
