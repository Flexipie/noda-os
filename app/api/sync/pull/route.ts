import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient, getCurrentUserId } from '@/lib/supabase/server';
import type { PullRequest, PullResponse } from '@/lib/sync/types';
import type { Node } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    // Get user ID from Clerk
    const userId = await getCurrentUserId();

    // Parse request body
    const body: PullRequest = await request.json();
    const { since } = body;

    // Create Supabase client
    const supabase = await createSupabaseServerClient();

    // Build query
    let query = supabase
      .from('nodes')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    // Filter by timestamp if provided
    if (since) {
      query = query.gt('updated_at', since);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Supabase pull error:', error);
      return NextResponse.json(
        { error: 'Failed to pull nodes from server' },
        { status: 500 }
      );
    }

    // Transform Supabase data to Node format
    const nodes: Node[] = (data || []).map((row) => ({
      id: row.id,
      type: row.type as 'folder' | 'note' | 'todo',
      title: row.title,
      content: row.content,
      parentId: row.parent_id,
      tags: row.tags || [],
      orderIndex: row.order_index,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      isArchived: row.is_archived,
      isPinned: row.is_pinned,
    }));

    const response: PullResponse = {
      nodes,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Pull sync error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
