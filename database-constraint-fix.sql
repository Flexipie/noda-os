-- Fix the nodes table constraint to allow 'file' type
-- Run this in your Supabase SQL Editor

-- First, drop the existing constraint
ALTER TABLE nodes DROP CONSTRAINT IF EXISTS nodes_type_check;

-- Add the new constraint that includes 'file' type
ALTER TABLE nodes ADD CONSTRAINT nodes_type_check 
  CHECK (type IN ('folder', 'note', 'todo', 'file'));

-- Verify the constraint was added
SELECT conname, pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conrelid = 'nodes'::regclass 
AND contype = 'c';