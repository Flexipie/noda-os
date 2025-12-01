// Habit Tracking Types

export type FrequencyType = 'daily' | 'weekly' | 'specific_days' | 'custom';

export interface FrequencyConfig {
  daysOfWeek?: number[]; // 0 = Sunday, 6 = Saturday
  interval?: number; // For custom intervals (e.g., every N days)
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  description?: string;
  frequencyType: FrequencyType;
  frequencyConfig?: FrequencyConfig;
  tags: string[];
  reminderTime?: string; // HH:MM format
  reminderEnabled: boolean;
  color: string;
  icon?: string;
  targetCount: number; // Number of times per day/week
  orderIndex?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface HabitCompletion {
  id: string;
  userId: string;
  habitId: string;
  completedAt: Date;
  completionDate: Date; // Date only (for grouping)
  notes?: string;
  createdAt: Date;
}

export interface HabitWithProgress extends Habit {
  currentStreak: number;
  longestStreak: number;
  completionCount: number; // Today's completion count
  isDueToday: boolean;
  isCompletedToday: boolean;
  lastCompletedAt?: Date;
  completionHistory: HabitCompletion[]; // Recent completions
}

export interface HabitStats {
  habitId: string;
  totalCompletions: number;
  currentStreak: number;
  longestStreak: number;
  completionRate: number; // 0-100
  lastCompletedAt?: Date;
}

export interface CreateHabitInput {
  name: string;
  description?: string;
  frequencyType: FrequencyType;
  frequencyConfig?: FrequencyConfig;
  tags?: string[];
  reminderTime?: string;
  reminderEnabled?: boolean;
  color?: string;
  icon?: string;
  targetCount?: number;
}

export interface UpdateHabitInput {
  name?: string;
  description?: string;
  frequencyType?: FrequencyType;
  frequencyConfig?: FrequencyConfig;
  tags?: string[];
  reminderTime?: string;
  reminderEnabled?: boolean;
  color?: string;
  icon?: string;
  targetCount?: number;
  orderIndex?: number;
  isActive?: boolean;
}
