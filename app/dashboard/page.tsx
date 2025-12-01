"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MainPane } from "@/components/layout/MainPane";
import { DndProvider } from "@/components/dnd/DndProvider";
import { HabitCard } from "@/components/habits/HabitCard";
import { ProgressRing } from "@/components/habits/ProgressRing";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Flame, Zap, TrendingUp, Plus } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function DashboardPage() {
  const {
    habits,
    loadHabits,
    completeHabit,
    uncompleteHabit,
    userStats,
    categoryStats,
    momentumData,
    loadGamification,
    userId,
    setUserId,
  } = useStore();

  useEffect(() => {
    // Set user ID (in production this would come from auth)
    if (!userId) {
      setUserId("local-user");
    }
  }, [userId, setUserId]);

  useEffect(() => {
    if (userId) {
      loadHabits();
      loadGamification();
    }
  }, [userId, loadHabits, loadGamification]);

  const habitsDueToday = habits.filter((h) => h.isDueToday);
  const completedHabitsToday = habitsDueToday.filter((h) => h.isCompletedToday);
  const habitCompletionRate =
    habitsDueToday.length > 0
      ? (completedHabitsToday.length / habitsDueToday.length) * 100
      : 0;

  const handleCompleteHabit = async (habitId: string) => {
    await completeHabit(habitId);
  };

  const handleUncompleteHabit = async (habitId: string) => {
    await uncompleteHabit(habitId);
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
          <p className="text-muted-foreground">
            Your daily overview and progress tracker
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {/* XP & Level Card */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm text-muted-foreground">Level</p>
                <p className="text-2xl font-bold">{userStats?.currentLevel || 1}</p>
              </div>
              <Zap className="h-8 w-8 text-primary" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">XP</span>
                <span className="font-medium">{userStats?.totalXp || 0}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{
                    width: `${
                      userStats?.totalXp
                        ? ((userStats.totalXp % 100) / 100) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </Card>

          {/* Streak Card */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm text-muted-foreground">Current Streak</p>
                <p className="text-2xl font-bold">{userStats?.currentStreak || 0}</p>
              </div>
              <Flame className="h-8 w-8 text-orange-500" />
            </div>
            <div className="text-sm text-muted-foreground">
              Best: {userStats?.longestStreak || 0} days
            </div>
          </Card>

          {/* Habits Today Card */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm text-muted-foreground">Habits Today</p>
                <p className="text-2xl font-bold">
                  {completedHabitsToday.length}/{habitsDueToday.length}
                </p>
              </div>
              <ProgressRing
                progress={habitCompletionRate}
                size={48}
                strokeWidth={4}
                showPercentage
              />
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content - Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Habits Due Today */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Habits Today</h2>
                <Button size="sm" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Habit
                </Button>
              </div>

              {habitsDueToday.length === 0 ? (
                <Card className="p-8 text-center">
                  <p className="text-muted-foreground">
                    No habits due today. Create one to get started!
                  </p>
                </Card>
              ) : (
                <div className="space-y-3">
                  {habitsDueToday.map((habit) => (
                    <HabitCard
                      key={habit.id}
                      habit={habit}
                      onComplete={handleCompleteHabit}
                      onUncomplete={handleUncompleteHabit}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Momentum Graph Placeholder */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                30-Day Momentum
              </h3>
              <div className="h-48 flex items-center justify-center bg-muted/20 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Momentum graph coming soon
                </p>
              </div>
            </Card>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Category XP */}
            {categoryStats.length > 0 && (
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Category Progress</h3>
                <div className="space-y-4">
                  {categoryStats.slice(0, 5).map((category) => (
                    <div key={category.category}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium">#{category.category}</span>
                        <span className="text-muted-foreground">
                          Lv. {category.level}
                        </span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${category.percentage}%`,
                            backgroundColor: category.color,
                          }}
                        />
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {category.totalXp} XP
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* All Habits */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">All Habits</h3>
              <ScrollArea className="h-64">
                <div className="space-y-2">
                  {habits.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No habits yet
                    </p>
                  ) : (
                    habits.map((habit) => (
                      <div
                        key={habit.id}
                        className="flex items-center justify-between p-2 rounded-md hover:bg-accent cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ backgroundColor: habit.color }}
                          />
                          <span className="text-sm truncate">{habit.name}</span>
                        </div>
                        {habit.currentStreak > 0 && (
                          <div className="flex items-center gap-1 text-orange-500 flex-shrink-0">
                            <Flame className="h-3 w-3" />
                            <span className="text-xs font-bold">
                              {habit.currentStreak}
                            </span>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </Card>
          </div>
        </div>
      </div>
          </MainPane>
        </div>
      </div>
    </DndProvider>
  );
}
