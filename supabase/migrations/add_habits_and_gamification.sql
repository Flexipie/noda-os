-- Migration: Add Habits and Gamification System
-- Creates tables for habit tracking, XP/levels, streaks, and momentum tracking

-- Table: habits
CREATE TABLE IF NOT EXISTS habits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  frequency_type TEXT NOT NULL CHECK (frequency_type IN ('daily', 'weekly', 'specific_days', 'custom')),
  frequency_config JSONB, -- { daysOfWeek: [0,1,2], interval: 1 }
  tags TEXT[] DEFAULT '{}',
  reminder_time TIME, -- Optional HH:MM format
  reminder_enabled BOOLEAN DEFAULT false,
  color TEXT DEFAULT '#3B82F6',
  icon TEXT,
  target_count INTEGER DEFAULT 1,
  order_index INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_habits_user_id ON habits(user_id);
CREATE INDEX idx_habits_active ON habits(user_id, is_active);
CREATE INDEX idx_habits_tags ON habits USING GIN(tags);

-- Table: habit_completions
CREATE TABLE IF NOT EXISTS habit_completions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completion_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_completions_habit ON habit_completions(habit_id);
CREATE INDEX idx_completions_date ON habit_completions(user_id, completion_date DESC);
CREATE INDEX idx_completions_habit_date ON habit_completions(habit_id, completion_date);
CREATE UNIQUE INDEX idx_unique_completion ON habit_completions(habit_id, completion_date, completed_at);

-- Table: user_stats (Gamification)
CREATE TABLE IF NOT EXISTS user_stats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL UNIQUE,
  total_xp INTEGER DEFAULT 0,
  current_level INTEGER DEFAULT 1,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_activity_date DATE,
  category_xp JSONB DEFAULT '{}',
  achievements JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_stats_user ON user_stats(user_id);

-- Table: xp_events (XP Transaction Log)
CREATE TABLE IF NOT EXISTS xp_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  xp_amount INTEGER NOT NULL,
  source_id UUID,
  source_type TEXT,
  category TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_xp_events_user ON xp_events(user_id, created_at DESC);
CREATE INDEX idx_xp_events_type ON xp_events(user_id, event_type);
CREATE INDEX idx_xp_events_category ON xp_events(user_id, category);

-- Table: daily_snapshots (For momentum tracking)
CREATE TABLE IF NOT EXISTS daily_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  snapshot_date DATE NOT NULL,
  habits_completed INTEGER DEFAULT 0,
  habits_due INTEGER DEFAULT 0,
  tasks_completed INTEGER DEFAULT 0,
  pomodoros_completed INTEGER DEFAULT 0,
  total_xp_earned INTEGER DEFAULT 0,
  streak INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(user_id, snapshot_date)
);

CREATE INDEX idx_snapshots_user_date ON daily_snapshots(user_id, snapshot_date DESC);

-- Enable RLS
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_snapshots ENABLE ROW LEVEL SECURITY;

-- RLS Policies (users can only access their own data)
CREATE POLICY "Users can view own habits"
  ON habits FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert own habits"
  ON habits FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own habits"
  ON habits FOR UPDATE
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users can delete own habits"
  ON habits FOR DELETE
  USING (auth.uid()::text = user_id);

-- Similar policies for other tables
CREATE POLICY "Users can view own completions"
  ON habit_completions FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert own completions"
  ON habit_completions FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can view own stats"
  ON user_stats FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert own stats"
  ON user_stats FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own stats"
  ON user_stats FOR UPDATE
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users can view own xp events"
  ON xp_events FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert own xp events"
  ON xp_events FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can view own snapshots"
  ON daily_snapshots FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users can insert own snapshots"
  ON daily_snapshots FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own snapshots"
  ON daily_snapshots FOR UPDATE
  USING (auth.uid()::text = user_id);
