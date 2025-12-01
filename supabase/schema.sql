-- Noda OS Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create nodes table
CREATE TABLE IF NOT EXISTS nodes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('folder', 'note', 'todo', 'file')),
  title TEXT NOT NULL,
  content TEXT,
  parent_id UUID,
  tags TEXT[] DEFAULT '{}',
  order_index INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_archived BOOLEAN DEFAULT FALSE,
  is_pinned BOOLEAN DEFAULT FALSE,

  -- Foreign key constraint for parent relationship
  CONSTRAINT fk_parent FOREIGN KEY (parent_id) REFERENCES nodes(id) ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_nodes_user_id ON nodes(user_id);
CREATE INDEX IF NOT EXISTS idx_nodes_parent_id ON nodes(parent_id);
CREATE INDEX IF NOT EXISTS idx_nodes_updated_at ON nodes(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_nodes_type ON nodes(type);
CREATE INDEX IF NOT EXISTS idx_nodes_tags ON nodes USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_nodes_user_parent ON nodes(user_id, parent_id);

-- Enable Row Level Security
ALTER TABLE nodes ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their own nodes" ON nodes;
DROP POLICY IF EXISTS "Users can insert their own nodes" ON nodes;
DROP POLICY IF EXISTS "Users can update their own nodes" ON nodes;
DROP POLICY IF EXISTS "Users can delete their own nodes" ON nodes;

-- Create RLS policies
-- Note: We use auth.jwt() to get the Clerk user_id from the JWT token
CREATE POLICY "Users can view their own nodes"
  ON nodes FOR SELECT
  USING (
    user_id = COALESCE(
      current_setting('request.jwt.claims', true)::json->>'sub',
      auth.uid()::text
    )
  );

CREATE POLICY "Users can insert their own nodes"
  ON nodes FOR INSERT
  WITH CHECK (
    user_id = COALESCE(
      current_setting('request.jwt.claims', true)::json->>'sub',
      auth.uid()::text
    )
  );

CREATE POLICY "Users can update their own nodes"
  ON nodes FOR UPDATE
  USING (
    user_id = COALESCE(
      current_setting('request.jwt.claims', true)::json->>'sub',
      auth.uid()::text
    )
  )
  WITH CHECK (
    user_id = COALESCE(
      current_setting('request.jwt.claims', true)::json->>'sub',
      auth.uid()::text
    )
  );

CREATE POLICY "Users can delete their own nodes"
  ON nodes FOR DELETE
  USING (
    user_id = COALESCE(
      current_setting('request.jwt.claims', true)::json->>'sub',
      auth.uid()::text
    )
  );

-- Create a function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update updated_at
DROP TRIGGER IF EXISTS update_nodes_updated_at ON nodes;
CREATE TRIGGER update_nodes_updated_at
  BEFORE UPDATE ON nodes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create links table for bidirectional relationships
CREATE TABLE IF NOT EXISTS links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  source_node_id UUID NOT NULL,
  target_node_id UUID NOT NULL,
  link_type TEXT DEFAULT 'reference' CHECK (link_type IN ('reference', 'depends_on', 'inspired_by', 'contradicts', 'extends')),
  context_text TEXT, -- The text around the link for context
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Foreign key constraints
  CONSTRAINT fk_source_node FOREIGN KEY (source_node_id) REFERENCES nodes(id) ON DELETE CASCADE,
  CONSTRAINT fk_target_node FOREIGN KEY (target_node_id) REFERENCES nodes(id) ON DELETE CASCADE,
  
  -- Prevent duplicate links
  CONSTRAINT unique_link UNIQUE(source_node_id, target_node_id, link_type)
);

-- Create indexes for performance on links table
CREATE INDEX IF NOT EXISTS idx_links_user_id ON links(user_id);
CREATE INDEX IF NOT EXISTS idx_links_source_node ON links(source_node_id);
CREATE INDEX IF NOT EXISTS idx_links_target_node ON links(target_node_id);
CREATE INDEX IF NOT EXISTS idx_links_type ON links(link_type);
CREATE INDEX IF NOT EXISTS idx_links_user_source ON links(user_id, source_node_id);
CREATE INDEX IF NOT EXISTS idx_links_user_target ON links(user_id, target_node_id);

-- Enable Row Level Security for links
ALTER TABLE links ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their own links" ON links;
DROP POLICY IF EXISTS "Users can insert their own links" ON links;
DROP POLICY IF EXISTS "Users can update their own links" ON links;
DROP POLICY IF EXISTS "Users can delete their own links" ON links;

-- Create RLS policies for links
CREATE POLICY "Users can view their own links"
  ON links FOR SELECT
  USING (
    user_id = COALESCE(
      current_setting('request.jwt.claims', true)::json->>'sub',
      auth.uid()::text
    )
  );

CREATE POLICY "Users can insert their own links"
  ON links FOR INSERT
  WITH CHECK (
    user_id = COALESCE(
      current_setting('request.jwt.claims', true)::json->>'sub',
      auth.uid()::text
    )
  );

CREATE POLICY "Users can update their own links"
  ON links FOR UPDATE
  USING (
    user_id = COALESCE(
      current_setting('request.jwt.claims', true)::json->>'sub',
      auth.uid()::text
    )
  )
  WITH CHECK (
    user_id = COALESCE(
      current_setting('request.jwt.claims', true)::json->>'sub',
      auth.uid()::text
    )
  );

CREATE POLICY "Users can delete their own links"
  ON links FOR DELETE
  USING (
    user_id = COALESCE(
      current_setting('request.jwt.claims', true)::json->>'sub',
      auth.uid()::text
    )
  );

-- Create trigger to auto-update updated_at for links
DROP TRIGGER IF EXISTS update_links_updated_at ON links;
CREATE TRIGGER update_links_updated_at
  BEFORE UPDATE ON links
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions (optional, depends on your Supabase setup)
-- GRANT ALL ON nodes TO authenticated;
-- GRANT ALL ON nodes TO service_role;
-- GRANT ALL ON links TO authenticated;
-- GRANT ALL ON links TO service_role;

-- Example: Insert a test node (you can remove this after testing)
-- INSERT INTO nodes (user_id, type, title, content)
-- VALUES ('test-user-id', 'note', 'Test Note', 'This is a test note content');
