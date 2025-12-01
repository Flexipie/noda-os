import {
  createHabit as dbCreateHabit,
  getHabit,
  getAllHabits,
  getActiveHabits,
  updateHabit as dbUpdateHabit,
  deleteHabit as dbDeleteHabit,
  createHabitCompletion,
  getHabitCompletions,
  getHabitCompletionsByDate,
  deleteHabitCompletion,
} from "@/lib/db";
import type {
  Habit,
  HabitCompletion,
  HabitWithProgress,
  HabitStats,
  CreateHabitInput,
  UpdateHabitInput,
  FrequencyType,
} from "@/lib/types/habits";
import {
  startOfDay,
  endOfDay,
  isToday,
  differenceInDays,
  subDays,
  getDay,
  parseISO,
} from "date-fns";

export class HabitService {
  /**
   * Create a new habit
   */
  static async createHabit(
    userId: string,
    input: CreateHabitInput
  ): Promise<Habit> {
    const habit = await dbCreateHabit({
      userId,
      name: input.name,
      description: input.description,
      frequencyType: input.frequencyType,
      frequencyConfig: input.frequencyConfig,
      tags: input.tags || [],
      reminderTime: input.reminderTime,
      reminderEnabled: input.reminderEnabled ?? false,
      color: input.color || "#3B82F6",
      icon: input.icon,
      targetCount: input.targetCount || 1,
      isActive: true,
    });

    return habit;
  }

  /**
   * Update an existing habit
   */
  static async updateHabit(
    id: string,
    updates: UpdateHabitInput
  ): Promise<void> {
    await dbUpdateHabit(id, updates);
  }

  /**
   * Delete a habit and all its completions
   */
  static async deleteHabit(id: string): Promise<void> {
    await dbDeleteHabit(id);
  }

  /**
   * Get all active habits for a user with progress data
   */
  static async getActiveHabitsWithProgress(
    userId: string
  ): Promise<HabitWithProgress[]> {
    const habits = await getActiveHabits(userId);
    const today = new Date();

    const habitsWithProgress = await Promise.all(
      habits.map(async (habit) => {
        const completions = await getHabitCompletions(habit.id);
        const stats = this.calculateHabitStats(habit, completions);
        const isDueToday = this.isHabitDueToday(habit, today);
        const todayCompletions = completions.filter((c) =>
          isToday(c.completionDate)
        );

        return {
          ...habit,
          currentStreak: stats.currentStreak,
          longestStreak: stats.longestStreak,
          completionCount: todayCompletions.length,
          isDueToday,
          isCompletedToday: todayCompletions.length >= habit.targetCount,
          lastCompletedAt: stats.lastCompletedAt,
          completionHistory: completions.slice(0, 30), // Last 30 completions
        };
      })
    );

    return habitsWithProgress;
  }

  /**
   * Complete a habit for today
   */
  static async completeHabit(
    userId: string,
    habitId: string,
    notes?: string
  ): Promise<HabitCompletion> {
    const now = new Date();
    const completionDate = startOfDay(now);

    const completion = await createHabitCompletion({
      userId,
      habitId,
      completedAt: now,
      completionDate,
      notes,
    });

    return completion;
  }

  /**
   * Uncomplete a habit (remove latest completion for today)
   */
  static async uncompleteHabit(
    userId: string,
    habitId: string
  ): Promise<void> {
    const today = new Date();
    const completions = await getHabitCompletionsByDate(userId, today);
    const habitCompletions = completions.filter(
      (c) => c.habitId === habitId
    );

    if (habitCompletions.length > 0) {
      // Delete the most recent completion
      const latest = habitCompletions.sort(
        (a, b) => b.completedAt.getTime() - a.completedAt.getTime()
      )[0];
      await deleteHabitCompletion(latest.id);
    }
  }

  /**
   * Calculate habit statistics
   */
  static calculateHabitStats(
    habit: Habit,
    completions: HabitCompletion[]
  ): HabitStats {
    if (completions.length === 0) {
      return {
        habitId: habit.id,
        totalCompletions: 0,
        currentStreak: 0,
        longestStreak: 0,
        completionRate: 0,
      };
    }

    // Sort completions by date (newest first)
    const sorted = [...completions].sort(
      (a, b) => b.completionDate.getTime() - a.completionDate.getTime()
    );

    const totalCompletions = completions.length;
    const lastCompletedAt = sorted[0].completedAt;

    // Calculate current streak
    const currentStreak = this.calculateCurrentStreak(habit, sorted);

    // Calculate longest streak
    const longestStreak = this.calculateLongestStreak(habit, sorted);

    // Calculate completion rate (last 30 days)
    const completionRate = this.calculateCompletionRate(habit, sorted);

    return {
      habitId: habit.id,
      totalCompletions,
      currentStreak,
      longestStreak,
      completionRate,
      lastCompletedAt,
    };
  }

  /**
   * Calculate current streak
   */
  private static calculateCurrentStreak(
    habit: Habit,
    sortedCompletions: HabitCompletion[]
  ): number {
    if (sortedCompletions.length === 0) return 0;

    const today = startOfDay(new Date());
    let streak = 0;
    let checkDate = today;

    // Group completions by date
    const completionsByDate = new Map<string, number>();
    sortedCompletions.forEach((c) => {
      const dateKey = startOfDay(c.completionDate).toISOString();
      completionsByDate.set(
        dateKey,
        (completionsByDate.get(dateKey) || 0) + 1
      );
    });

    // Check each day backwards
    while (true) {
      const dateKey = checkDate.toISOString();
      const completionCount = completionsByDate.get(dateKey) || 0;

      // Check if habit was due on this day
      const wasDue = this.isHabitDueOnDate(habit, checkDate);

      if (wasDue) {
        if (completionCount >= habit.targetCount) {
          streak++;
        } else {
          // Streak broken - but allow grace period for today
          if (checkDate.getTime() === today.getTime()) {
            // Today is not complete yet, don't break streak
          } else {
            break;
          }
        }
      }

      // Move to previous day
      checkDate = subDays(checkDate, 1);

      // Safety limit - don't go back more than 365 days
      if (differenceInDays(today, checkDate) > 365) break;
    }

    return streak;
  }

  /**
   * Calculate longest streak
   */
  private static calculateLongestStreak(
    habit: Habit,
    sortedCompletions: HabitCompletion[]
  ): number {
    if (sortedCompletions.length === 0) return 0;

    // Group completions by date
    const completionsByDate = new Map<string, number>();
    sortedCompletions.forEach((c) => {
      const dateKey = startOfDay(c.completionDate).toISOString();
      completionsByDate.set(
        dateKey,
        (completionsByDate.get(dateKey) || 0) + 1
      );
    });

    const dates = Array.from(completionsByDate.keys())
      .map((d) => new Date(d))
      .sort((a, b) => a.getTime() - b.getTime());

    if (dates.length === 0) return 0;

    let longestStreak = 0;
    let currentStreak = 0;
    let lastDate: Date | null = null;

    dates.forEach((date) => {
      const completionCount =
        completionsByDate.get(date.toISOString()) || 0;

      if (completionCount >= habit.targetCount) {
        if (lastDate === null || differenceInDays(date, lastDate) <= 1) {
          currentStreak++;
        } else {
          longestStreak = Math.max(longestStreak, currentStreak);
          currentStreak = 1;
        }
        lastDate = date;
      }
    });

    longestStreak = Math.max(longestStreak, currentStreak);
    return longestStreak;
  }

  /**
   * Calculate completion rate (last 30 days)
   */
  private static calculateCompletionRate(
    habit: Habit,
    sortedCompletions: HabitCompletion[]
  ): number {
    const today = startOfDay(new Date());
    const thirtyDaysAgo = subDays(today, 30);

    // Count how many days the habit was due in last 30 days
    let daysDue = 0;
    let daysCompleted = 0;

    const completionsByDate = new Map<string, number>();
    sortedCompletions.forEach((c) => {
      const dateKey = startOfDay(c.completionDate).toISOString();
      completionsByDate.set(
        dateKey,
        (completionsByDate.get(dateKey) || 0) + 1
      );
    });

    for (let i = 0; i <= 30; i++) {
      const checkDate = subDays(today, i);
      const wasDue = this.isHabitDueOnDate(habit, checkDate);

      if (wasDue) {
        daysDue++;
        const dateKey = checkDate.toISOString();
        const completionCount = completionsByDate.get(dateKey) || 0;
        if (completionCount >= habit.targetCount) {
          daysCompleted++;
        }
      }
    }

    if (daysDue === 0) return 0;
    return Math.round((daysCompleted / daysDue) * 100);
  }

  /**
   * Check if a habit is due today
   */
  static isHabitDueToday(habit: Habit, date: Date = new Date()): boolean {
    return this.isHabitDueOnDate(habit, date);
  }

  /**
   * Check if a habit is due on a specific date
   */
  private static isHabitDueOnDate(habit: Habit, date: Date): boolean {
    const dayOfWeek = getDay(date); // 0 = Sunday, 6 = Saturday

    switch (habit.frequencyType) {
      case "daily":
        return true;

      case "weekly":
        // Due once per week - we'll say it's due on the first day of the week
        return dayOfWeek === 0; // Sunday

      case "specific_days":
        if (!habit.frequencyConfig?.daysOfWeek) return false;
        return habit.frequencyConfig.daysOfWeek.includes(dayOfWeek);

      case "custom":
        // For custom intervals, check if it's been enough days since creation
        if (!habit.frequencyConfig?.interval) return false;
        const daysSinceCreation = differenceInDays(
          date,
          startOfDay(habit.createdAt)
        );
        return daysSinceCreation % habit.frequencyConfig.interval === 0;

      default:
        return false;
    }
  }

  /**
   * Get habits due today
   */
  static async getHabitsDueToday(
    userId: string
  ): Promise<HabitWithProgress[]> {
    const allHabits = await this.getActiveHabitsWithProgress(userId);
    return allHabits.filter((h) => h.isDueToday);
  }

  /**
   * Get habit completion history
   */
  static async getHabitHistory(habitId: string): Promise<HabitCompletion[]> {
    return getHabitCompletions(habitId);
  }
}
