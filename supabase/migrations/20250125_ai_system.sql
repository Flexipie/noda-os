-- AI System Schema
-- Embeddings storage, usage tracking, and quota management

-- Enable pgvector extension for vector similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- Node embeddings table
CREATE TABLE IF NOT EXISTS node_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  node_id UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  embedding vector(1536), -- OpenAI text-embedding-3-small dimension
  content_hash TEXT NOT NULL, -- Hash of content to detect changes
  tokens INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(node_id)
);

-- Index for vector similarity search
CREATE INDEX IF NOT EXISTS node_embeddings_embedding_idx
  ON node_embeddings USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- Index for node lookup
CREATE INDEX IF NOT EXISTS node_embeddings_node_id_idx ON node_embeddings(node_id);

-- AI settings per user
CREATE TABLE IF NOT EXISTS users_ai_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL UNIQUE,
  mode TEXT NOT NULL DEFAULT 'byok' CHECK (mode IN ('byok', 'managed')),
  provider TEXT NOT NULL DEFAULT 'openai' CHECK (provider IN ('openai', 'anthropic')),
  api_key_encrypted TEXT, -- Encrypted API key for BYOK mode
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'unlimited')),
  monthly_token_limit INTEGER NOT NULL DEFAULT 50000,
  current_month_usage INTEGER NOT NULL DEFAULT 0,
  usage_reset_date TIMESTAMPTZ NOT NULL DEFAULT (DATE_TRUNC('month', NOW()) + INTERVAL '1 month'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for user lookup
CREATE INDEX IF NOT EXISTS users_ai_settings_user_id_idx ON users_ai_settings(user_id);

-- AI usage logs
CREATE TABLE IF NOT EXISTS ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('chat', 'embed', 'search')),
  provider TEXT NOT NULL,
  model TEXT,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  estimated_cost DECIMAL(10, 6) NOT NULL DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for analytics
CREATE INDEX IF NOT EXISTS ai_usage_logs_user_id_idx ON ai_usage_logs(user_id);
CREATE INDEX IF NOT EXISTS ai_usage_logs_created_at_idx ON ai_usage_logs(created_at);
CREATE INDEX IF NOT EXISTS ai_usage_logs_type_idx ON ai_usage_logs(type);

-- Chat sessions (optional - for persisting conversations)
CREATE TABLE IF NOT EXISTS ai_chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  title TEXT,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for user sessions
CREATE INDEX IF NOT EXISTS ai_chat_sessions_user_id_idx ON ai_chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS ai_chat_sessions_updated_at_idx ON ai_chat_sessions(updated_at);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_node_embeddings_updated_at BEFORE UPDATE ON node_embeddings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_ai_settings_updated_at BEFORE UPDATE ON users_ai_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ai_chat_sessions_updated_at BEFORE UPDATE ON ai_chat_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to increment user's AI usage
CREATE OR REPLACE FUNCTION increment_ai_usage(p_user_id TEXT, p_tokens INTEGER)
RETURNS void AS $$
BEGIN
  INSERT INTO users_ai_settings (user_id, current_month_usage)
  VALUES (p_user_id, p_tokens)
  ON CONFLICT (user_id)
  DO UPDATE SET current_month_usage = users_ai_settings.current_month_usage + p_tokens;
END;
$$ LANGUAGE plpgsql;

-- Function to reset monthly usage (call this monthly via cron job)
CREATE OR REPLACE FUNCTION reset_monthly_ai_usage()
RETURNS void AS $$
BEGIN
  UPDATE users_ai_settings
  SET
    current_month_usage = 0,
    usage_reset_date = DATE_TRUNC('month', NOW()) + INTERVAL '1 month'
  WHERE usage_reset_date <= NOW();
END;
$$ LANGUAGE plpgsql;

-- RLS Policies
ALTER TABLE node_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE users_ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_chat_sessions ENABLE ROW LEVEL SECURITY;

-- Users can read their own embeddings
CREATE POLICY "Users can view their node embeddings"
  ON node_embeddings FOR SELECT
  USING (node_id IN (SELECT id FROM nodes WHERE user_id = auth.uid()::text));

-- Users can manage their own AI settings
CREATE POLICY "Users can manage their AI settings"
  ON users_ai_settings FOR ALL
  USING (user_id = auth.uid()::text);

-- Users can view their own usage logs
CREATE POLICY "Users can view their usage logs"
  ON ai_usage_logs FOR SELECT
  USING (user_id = auth.uid()::text);

-- Users can manage their own chat sessions
CREATE POLICY "Users can manage their chat sessions"
  ON ai_chat_sessions FOR ALL
  USING (user_id = auth.uid()::text);
