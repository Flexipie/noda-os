-- Migration: Add 'file' type to nodes type constraint
-- Run this in your Supabase SQL Editor to fix the constraint violation

-- First, drop the existing constraint
ALTER TABLE nodes DROP CONSTRAINT IF EXISTS nodes_type_check;

-- Add the new constraint that includes 'file' type
ALTER TABLE nodes ADD CONSTRAINT nodes_type_check 
  CHECK (type IN ('folder', 'note', 'todo', 'file'));

-- Optional: Update existing 'note' and 'todo' types to 'file' for consistency
-- Uncomment the following lines if you want to migrate all existing data:
-- UPDATE nodes SET type = 'file' WHERE type = 'note';
-- UPDATE nodes SET type = 'file' WHERE type = 'todo';