# Supabase Setup Instructions

## Prerequisites
- Supabase account: https://supabase.com
- Project "Noda-OS" should already exist

## Steps

### 1. Get Your Supabase Credentials

1. Go to https://app.supabase.com
2. Select your "Noda-OS" project
3. Navigate to **Settings** → **API**
4. Copy the following:
   - **Project URL** (something like `https://xxxxx.supabase.co`)
   - **anon/public key** (starts with `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`)
   - **service_role key** (also starts with `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`)

### 2. Create `.env.local` File

1. Copy `.env.local.example` to `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```

2. Fill in your Supabase credentials in `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```

### 3. Run Database Schema

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Click **New Query**
4. Copy and paste the contents of `supabase/schema.sql`
5. Click **Run** to execute the SQL

This will:
- Create the `nodes` table
- Set up indexes for performance
- Enable Row Level Security (RLS)
- Create RLS policies for user isolation
- Add auto-update trigger for `updated_at` timestamp

### 4. Verify Setup

Run this query in the SQL Editor to verify the table was created:

```sql
SELECT * FROM nodes;
```

You should see an empty table with all the columns.

### 5. Test RLS Policies

The RLS policies ensure users can only access their own data. To test:

1. Try inserting a test row:
   ```sql
   INSERT INTO nodes (user_id, type, title, content)
   VALUES ('test-user-123', 'note', 'Test Note', 'Test content')
   RETURNING *;
   ```

2. The row should be inserted successfully.

## Database Schema Overview

### `nodes` Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key (auto-generated) |
| `user_id` | TEXT | Clerk user ID (from JWT) |
| `type` | TEXT | Node type: 'folder', 'note', or 'todo' |
| `title` | TEXT | Node title |
| `content` | TEXT | Node content (JSON for todos) |
| `parent_id` | UUID | Parent folder ID (nullable) |
| `tags` | TEXT[] | Array of tag strings |
| `order_index` | INTEGER | Manual ordering (future use) |
| `created_at` | TIMESTAMPTZ | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | Last update timestamp (auto-updated) |
| `is_archived` | BOOLEAN | Archive status |
| `is_pinned` | BOOLEAN | Pin status |

### Indexes

- `user_id` - Fast user lookup
- `parent_id` - Fast child node queries
- `updated_at` - Fast sync queries
- `type` - Filter by node type
- `tags` - GIN index for tag searches
- `user_id, parent_id` - Composite index for common queries

### Row Level Security

All queries are automatically filtered by `user_id` from the JWT token:
- Users can only SELECT, INSERT, UPDATE, DELETE their own nodes
- No user can see another user's data
- Enforced at the database level

## Next Steps

After completing this setup:
1. Configure Clerk authentication (see main README)
2. Restart your dev server: `npm run dev`
3. Sign in with Clerk
4. Your data will start syncing to Supabase automatically!

## Troubleshooting

### Issue: "permission denied for table nodes"
**Solution**: Make sure RLS is enabled and policies are created. Re-run the schema.sql file.

### Issue: "null value in column user_id violates not-null constraint"
**Solution**: Ensure you're authenticated with Clerk and the JWT token is being passed correctly.

### Issue: "relation nodes does not exist"
**Solution**: The schema wasn't created. Run `schema.sql` in the SQL Editor.

### Issue: Data not syncing
**Solution**:
1. Check browser console for errors
2. Verify `.env.local` has correct credentials
3. Restart dev server after adding env variables
4. Check Network tab to see if API calls are failing
