import {
  getUserStats,
  createUserStats,
  updateUserStats,
  createXPEvent,
  getXPEvents,
  getXPEventsByCategory,
  createDailySnapshot,
  getDailySnapshot,
  getDailySnapshots,
  updateDailySnapshot,
} from "@/lib/db";
import type {
  UserStats,
  XPEvent,
  XPEventType,
  DailySnapshot,
  CategoryStats,
  MomentumData,
  XPReward,
} from "@/lib/types/gamification";
import {
  XP_VALUES,
  getXpForLevel,
  getLevelForXp,
  getProgressToNextLevel,
  getLevelTitle,
} from "@/lib/types/gamification";
import { startOfDay, subDays, differenceInDays } from "date-fns";

export class XPService {
  /**
   * Get or create user stats
   */
  static async getUserStats(userId: string): Promise<UserStats> {
    let stats = await getUserStats(userId);

    if (!stats) {
      stats = await createUserStats({
        userId,
        totalXp: 0,
        currentLevel: 1,
        currentStreak: 0,
        longestStreak: 0,
        categoryXp: {},
        achievements: [],
      });
    }

    return stats;
  }

  /**
   * Award XP to a user
   */
  static async awardXP(
    userId: string,
    eventType: XPEventType,
    xpAmount: number,
    options?: {
      sourceId?: string;
      sourceType?: string;
      category?: string;
      metadata?: Record<string, any>;
    }
  ): Promise<XPReward> {
    // Create XP event
    const event = await createXPEvent({
      userId,
      eventType,
      xpAmount,
      sourceId: options?.sourceId,
      sourceType: options?.sourceType,
      category: options?.category,
      metadata: options?.metadata,
    });

    // Update user stats
    const stats = await this.getUserStats(userId);
    const newTotalXp = stats.totalXp + xpAmount;
    const oldLevel = stats.currentLevel;
    const newLevel = getLevelForXp(newTotalXp);

    // Update category XP if applicable
    const categoryXp = { ...stats.categoryXp };
    if (options?.category) {
      categoryXp[options.category] =
        (categoryXp[options.category] || 0) + xpAmount;
    }

    await updateUserStats(userId, {
      totalXp: newTotalXp,
      currentLevel: newLevel,
      categoryXp,
    });

    // Update daily snapshot
    await this.updateDailySnapshot(userId, { totalXpEarned: xpAmount });

    // Determine animation type
    let animation: XPReward["animation"] = "pulse";
    if (eventType === "streak_milestone") {
      animation = "streak";
    } else if (newLevel > oldLevel) {
      animation = "burst";
    }

    return {
      amount: xpAmount,
      reason: this.getXPReason(eventType),
      category: options?.category,
      animation,
    };
  }

  /**
   * Award XP for habit completion
   */
  static async awardHabitXP(
    userId: string,
    habitId: string,
    category?: string
  ): Promise<XPReward> {
    return this.awardXP(userId, "habit_complete", XP_VALUES.HABIT_COMPLETE, {
      sourceId: habitId,
      sourceType: "habit",
      category,
    });
  }

  /**
   * Award XP for task completion
   */
  static async awardTaskXP(
    userId: string,
    taskId: string,
    category?: string
  ): Promise<XPReward> {
    return this.awardXP(userId, "task_complete", XP_VALUES.TASK_COMPLETE, {
      sourceId: taskId,
      sourceType: "task",
      category,
    });
  }

  /**
   * Award XP for pomodoro completion
   */
  static async awardPomodoroXP(
    userId: string,
    pomodoroId: string,
    category?: string
  ): Promise<XPReward> {
    return this.awardXP(
      userId,
      "pomodoro_complete",
      XP_VALUES.POMODORO_COMPLETE,
      {
        sourceId: pomodoroId,
        sourceType: "pomodoro",
        category,
      }
    );
  }

  /**
   * Update user streak
   */
  static async updateStreak(
    userId: string,
    currentStreak: number
  ): Promise<void> {
    const stats = await this.getUserStats(userId);
    const longestStreak = Math.max(stats.longestStreak, currentStreak);

    await updateUserStats(userId, {
      currentStreak,
      longestStreak,
      lastActivityDate: new Date(),
    });

    // Award milestone XP
    if (currentStreak === 3 && !this.hasStreakMilestone(stats, 3)) {
      await this.awardXP(
        userId,
        "streak_milestone",
        XP_VALUES.STREAK_MILESTONE_3,
        {
          metadata: { milestone: 3 },
        }
      );
    } else if (currentStreak === 7 && !this.hasStreakMilestone(stats, 7)) {
      await this.awardXP(
        userId,
        "streak_milestone",
        XP_VALUES.STREAK_MILESTONE_7,
        {
          metadata: { milestone: 7 },
        }
      );
    } else if (currentStreak === 30 && !this.hasStreakMilestone(stats, 30)) {
      await this.awardXP(
        userId,
        "streak_milestone",
        XP_VALUES.STREAK_MILESTONE_30,
        {
          metadata: { milestone: 30 },
        }
      );
    } else if (currentStreak === 100 && !this.hasStreakMilestone(stats, 100)) {
      await this.awardXP(
        userId,
        "streak_milestone",
        XP_VALUES.STREAK_MILESTONE_100,
        {
          metadata: { milestone: 100 },
        }
      );
    }
  }

  /**
   * Check if user has already received a streak milestone
   */
  private static hasStreakMilestone(
    stats: UserStats,
    milestone: number
  ): boolean {
    return stats.longestStreak >= milestone;
  }

  /**
   * Get user's current level progress
   */
  static async getLevelProgress(userId: string): Promise<{
    currentLevel: number;
    currentXp: number;
    levelTitle: string;
    progress: {
      current: number;
      required: number;
      percentage: number;
    };
  }> {
    const stats = await this.getUserStats(userId);
    const progress = getProgressToNextLevel(stats.totalXp, stats.currentLevel);

    return {
      currentLevel: stats.currentLevel,
      currentXp: stats.totalXp,
      levelTitle: getLevelTitle(stats.currentLevel),
      progress,
    };
  }

  /**
   * Get category-based XP stats
   */
  static async getCategoryStats(userId: string): Promise<CategoryStats[]> {
    const stats = await this.getUserStats(userId);
    const categoryXp = stats.categoryXp;

    if (Object.keys(categoryXp).length === 0) return [];

    const totalCategoryXp = Object.values(categoryXp).reduce(
      (sum, xp) => sum + xp,
      0
    );

    // Color palette for categories
    const colors = [
      "#3B82F6", // blue
      "#10B981", // green
      "#F59E0B", // amber
      "#EF4444", // red
      "#8B5CF6", // purple
      "#EC4899", // pink
      "#06B6D4", // cyan
      "#F97316", // orange
    ];

    return Object.entries(categoryXp)
      .map(([category, xp], index) => ({
        category,
        totalXp: xp,
        level: getLevelForXp(xp),
        percentage:
          totalCategoryXp > 0 ? (xp / totalCategoryXp) * 100 : 0,
        color: colors[index % colors.length],
      }))
      .sort((a, b) => b.totalXp - a.totalXp);
  }

  /**
   * Update or create daily snapshot
   */
  static async updateDailySnapshot(
    userId: string,
    updates: {
      habitsCompleted?: number;
      habitsDue?: number;
      tasksCompleted?: number;
      pomodorosCompleted?: number;
      totalXpEarned?: number;
      streak?: number;
    }
  ): Promise<void> {
    const today = startOfDay(new Date());
    let snapshot = await getDailySnapshot(userId, today);

    if (!snapshot) {
      snapshot = await createDailySnapshot({
        userId,
        snapshotDate: today,
        habitsCompleted: 0,
        habitsDue: 0,
        tasksCompleted: 0,
        pomodorosCompleted: 0,
        totalXpEarned: 0,
        streak: 0,
      });
    }

    // Increment values
    const updatedData: Partial<DailySnapshot> = {};
    if (updates.habitsCompleted !== undefined) {
      updatedData.habitsCompleted =
        snapshot.habitsCompleted + updates.habitsCompleted;
    }
    if (updates.habitsDue !== undefined) {
      updatedData.habitsDue = updates.habitsDue;
    }
    if (updates.tasksCompleted !== undefined) {
      updatedData.tasksCompleted =
        snapshot.tasksCompleted + updates.tasksCompleted;
    }
    if (updates.pomodorosCompleted !== undefined) {
      updatedData.pomodorosCompleted =
        snapshot.pomodorosCompleted + updates.pomodorosCompleted;
    }
    if (updates.totalXpEarned !== undefined) {
      updatedData.totalXpEarned =
        snapshot.totalXpEarned + updates.totalXpEarned;
    }
    if (updates.streak !== undefined) {
      updatedData.streak = updates.streak;
    }

    await updateDailySnapshot(snapshot.id, updatedData);
  }

  /**
   * Get momentum data for the last N days
   */
  static async getMomentumData(
    userId: string,
    days: number = 30
  ): Promise<MomentumData[]> {
    const today = startOfDay(new Date());
    const startDate = subDays(today, days - 1);

    const snapshots = await getDailySnapshots(userId, startDate, today);

    // Create a map of snapshots by date
    const snapshotMap = new Map<string, DailySnapshot>();
    snapshots.forEach((s) => {
      const dateKey = startOfDay(s.snapshotDate).toISOString();
      snapshotMap.set(dateKey, s);
    });

    // Generate momentum data for each day
    const momentumData: MomentumData[] = [];
    for (let i = 0; i < days; i++) {
      const date = subDays(today, days - 1 - i);
      const dateKey = date.toISOString();
      const snapshot = snapshotMap.get(dateKey);

      if (snapshot) {
        // Calculate momentum score (0-100)
        const habitScore =
          snapshot.habitsDue > 0
            ? (snapshot.habitsCompleted / snapshot.habitsDue) * 50
            : 0;
        const taskScore = Math.min(snapshot.tasksCompleted * 10, 30); // Up to 30 points
        const pomodoroScore = Math.min(snapshot.pomodorosCompleted * 5, 20); // Up to 20 points

        const score = Math.min(100, habitScore + taskScore + pomodoroScore);

        momentumData.push({
          date,
          score: Math.round(score),
          habitsCompleted: snapshot.habitsCompleted,
          habitsDue: snapshot.habitsDue,
          tasksCompleted: snapshot.tasksCompleted,
          xpEarned: snapshot.totalXpEarned,
        });
      } else {
        momentumData.push({
          date,
          score: 0,
          habitsCompleted: 0,
          habitsDue: 0,
          tasksCompleted: 0,
          xpEarned: 0,
        });
      }
    }

    return momentumData;
  }

  /**
   * Get recent XP events
   */
  static async getRecentXPEvents(
    userId: string,
    limit: number = 10
  ): Promise<XPEvent[]> {
    return getXPEvents(userId, limit);
  }

  /**
   * Get XP reason text
   */
  private static getXPReason(eventType: XPEventType): string {
    switch (eventType) {
      case "habit_complete":
        return "Habit completed";
      case "task_complete":
        return "Task completed";
      case "pomodoro_complete":
        return "Pomodoro completed";
      case "ritual_complete":
        return "Ritual completed";
      case "streak_milestone":
        return "Streak milestone reached";
      case "level_up":
        return "Level up!";
      case "achievement_unlock":
        return "Achievement unlocked";
      default:
        return "XP earned";
    }
  }

  /**
   * Calculate overall streak based on daily activity
   */
  static async calculateOverallStreak(userId: string): Promise<number> {
    const today = startOfDay(new Date());
    let streak = 0;
    let checkDate = today;

    // Check last 365 days max
    for (let i = 0; i < 365; i++) {
      const snapshot = await getDailySnapshot(userId, checkDate);

      // Consider a day "active" if user completed any habits or tasks
      const wasActive =
        snapshot &&
        (snapshot.habitsCompleted > 0 || snapshot.tasksCompleted > 0);

      if (wasActive) {
        streak++;
      } else {
        // Allow grace period for today
        if (checkDate.getTime() === today.getTime()) {
          // Don't break streak yet
        } else {
          break;
        }
      }

      checkDate = subDays(checkDate, 1);
    }

    return streak;
  }
}
