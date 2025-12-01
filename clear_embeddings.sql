-- Clear all corrupted embeddings
-- Run this in your Supabase SQL editor

-- Step 1: Check current column definition
SELECT column_name, data_type, udt_name
FROM information_schema.columns
WHERE table_name = 'node_embeddings' AND column_name = 'embedding';

-- Step 2: Delete all corrupted embeddings
DELETE FROM node_embeddings;

-- Step 3: Verify the table is empty
SELECT COUNT(*) FROM node_embeddings;
