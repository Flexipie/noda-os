-- Migration: Convert all note and todo types to file type
-- This fixes the type system mismatch between "folder | file" and legacy "note | todo" types

-- Update all nodes with type 'note' to 'file'
UPDATE nodes
SET type = 'file', updated_at = NOW()
WHERE type = 'note';

-- Update all nodes with type 'todo' to 'file'
UPDATE nodes
SET type = 'file', updated_at = NOW()
WHERE type = 'todo';

-- Update all nodes with legacy type 'page' to 'file' (if any exist)
UPDATE nodes
SET type = 'file', updated_at = NOW()
WHERE type = 'page';

-- Update the constraint to only allow 'folder' and 'file' types
ALTER TABLE nodes DROP CONSTRAINT IF EXISTS nodes_type_check;
ALTER TABLE nodes ADD CONSTRAINT nodes_type_check
  CHECK (type IN ('folder', 'file'));
