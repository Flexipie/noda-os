// Gamification System Types

export type XPEventType =
  | 'habit_complete'
  | 'task_complete'
  | 'pomodoro_complete'
  | 'ritual_complete'
  | 'streak_milestone'
  | 'level_up'
  | 'achievement_unlock';

export interface UserStats {
  id: string;
  userId: string;
  totalXp: number;
  currentLevel: number;
  currentStreak: number;
  longestStreak: number;
  lastActivityDate?: Date;
  categoryXp: Record<string, number>; // { health: 500, coding: 300, ... }
  achievements: string[]; // Achievement IDs
  createdAt: Date;
  updatedAt: Date;
}

export interface XPEvent {
  id: string;
  userId: string;
  eventType: XPEventType;
  xpAmount: number;
  sourceId?: string; // ID of habit, task, etc.
  sourceType?: string; // 'habit', 'task', 'pomodoro'
  category?: string; // Derived from tags
  metadata?: Record<string, any>;
  createdAt: Date;
}

export interface DailySnapshot {
  id: string;
  userId: string;
  snapshotDate: Date;
  habitsCompleted: number;
  habitsDue: number;
  tasksCompleted: number;
  pomodorosCompleted: number;
  totalXpEarned: number;
  streak: number;
  createdAt: Date;
}

export interface LevelConfig {
  level: number;
  xpRequired: number; // Total XP needed to reach this level
  title: string; // "Novice", "Apprentice", "Expert", etc.
}

export interface CategoryStats {
  category: string;
  totalXp: number;
  level: number;
  percentage: number; // Of total XP
  color: string;
}

export interface MomentumData {
  date: Date;
  score: number; // 0-100 based on completion rate
  habitsCompleted: number;
  habitsDue: number;
  tasksCompleted: number;
  xpEarned: number;
}

export interface XPReward {
  amount: number;
  reason: string;
  category?: string;
  animation?: 'pulse' | 'burst' | 'streak';
}

// XP Configuration
export const XP_VALUES = {
  HABIT_COMPLETE: 10,
  TASK_COMPLETE: 5,
  POMODORO_COMPLETE: 3,
  RITUAL_COMPLETE: 15,
  STREAK_MILESTONE_3: 20,
  STREAK_MILESTONE_7: 50,
  STREAK_MILESTONE_30: 150,
  STREAK_MILESTONE_100: 500,
} as const;

// Level progression formula: 100 * (1.5 ^ level)
export function getXpForLevel(level: number): number {
  return Math.floor(100 * Math.pow(1.5, level - 1));
}

export function getLevelForXp(xp: number): number {
  let level = 1;
  while (xp >= getXpForLevel(level + 1)) {
    level++;
  }
  return level;
}

export function getProgressToNextLevel(currentXp: number, currentLevel: number): {
  current: number;
  required: number;
  percentage: number;
} {
  const currentLevelXp = getXpForLevel(currentLevel);
  const nextLevelXp = getXpForLevel(currentLevel + 1);
  const xpIntoLevel = currentXp - currentLevelXp;
  const xpNeeded = nextLevelXp - currentLevelXp;

  return {
    current: xpIntoLevel,
    required: xpNeeded,
    percentage: Math.min(100, (xpIntoLevel / xpNeeded) * 100),
  };
}

// Level titles
export const LEVEL_TITLES: Record<number, string> = {
  1: 'Novice',
  5: 'Apprentice',
  10: 'Adept',
  15: 'Expert',
  20: 'Master',
  25: 'Grandmaster',
  30: 'Legend',
};

export function getLevelTitle(level: number): string {
  const thresholds = Object.keys(LEVEL_TITLES)
    .map(Number)
    .sort((a, b) => b - a);

  for (const threshold of thresholds) {
    if (level >= threshold) {
      return LEVEL_TITLES[threshold];
    }
  }

  return 'Beginner';
}
