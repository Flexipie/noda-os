import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient, getCurrentUserId } from '@/lib/supabase/server';
import type { PushRequest } from '@/lib/sync/types';
import { validateNode } from '@/lib/sync/utils';

export async function POST(request: NextRequest) {
  try {
    // Get user ID from Clerk
    const userId = await getCurrentUserId();

    // Parse request body
    const body: PushRequest = await request.json();
    const { nodes } = body;

    if (!nodes || !Array.isArray(nodes)) {
      return NextResponse.json(
        { error: 'Invalid request: nodes array required' },
        { status: 400 }
      );
    }

    // Validate all nodes
    for (const node of nodes) {
      if (!validateNode(node)) {
        return NextResponse.json(
          { error: `Invalid node: ${node.id}` },
          { status: 400 }
        );
      }
    }

    // Create Supabase client
    const supabase = await createSupabaseServerClient();

    // Upsert nodes to Supabase
    const nodesToUpsert = nodes.map((node) => ({
      id: node.id,
      user_id: userId,
      type: node.type,
      title: node.title,
      content: node.content || null,
      parent_id: node.parentId || null,
      tags: node.tags || [],
      order_index: node.orderIndex || null,
      created_at: node.createdAt,
      updated_at: node.updatedAt,
      is_archived: node.isArchived || false,
      is_pinned: node.isPinned || false,
    }));

    const { error } = await supabase.from('nodes').upsert(nodesToUpsert, {
      onConflict: 'id',
    });

    if (error) {
      console.error('Supabase push error:', error);
      return NextResponse.json(
        { error: 'Failed to push nodes to server' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      count: nodes.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Push sync error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
