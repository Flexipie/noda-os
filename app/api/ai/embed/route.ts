import { NextRequest, NextResponse } from 'next/server';
import { AIProviderClient } from '@/lib/ai/provider';
import { EmbedRequest } from '@/lib/ai/types';
import { AI_MODE, OPENAI_API_KEY } from '@/lib/ai/config';
import { createSupabaseServerClient, getCurrentUserId } from '@/lib/supabase/server';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const userId = await getCurrentUserId();
    const supabase = await createSupabaseServerClient();

    const body: EmbedRequest & { apiKey?: string; nodeId?: string } = await request.json();

    // Determine API key based on mode
    let apiKey: string;

    if (AI_MODE === 'byok') {
      // BYOK mode: Use user-provided API key
      if (!body.apiKey) {
        return NextResponse.json(
          { error: 'API key required in BYOK mode' },
          { status: 400 }
        );
      }
      apiKey = body.apiKey;
    } else {
      // Managed mode: Use platform API key
      apiKey = OPENAI_API_KEY || '';

      if (!apiKey) {
        return NextResponse.json(
          { error: 'AI service not configured' },
          { status: 500 }
        );
      }

      // Check user's quota
      const { data: settings } = await supabase
        .from('users_ai_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (settings) {
        if (settings.current_month_usage >= settings.monthly_token_limit) {
          return NextResponse.json(
            { error: 'Monthly quota exceeded' },
            { status: 429 }
          );
        }
      }
    }

    // Generate content hash for change detection
    const contentHash = crypto
      .createHash('sha256')
      .update(body.text)
      .digest('hex');

    // Check if embedding already exists for this content
    if (body.nodeId) {
      const { data: existing } = await supabase
        .from('node_embeddings')
        .select('embedding, content_hash')
        .eq('node_id', body.nodeId)
        .single();

      if (existing && existing.content_hash === contentHash) {
        // Content hasn't changed, return existing embedding
        return NextResponse.json({
          embedding: existing.embedding,
          tokens: 0, // No new tokens used
          cached: true,
        });
      }
    }

    // Generate new embedding
    const client = new AIProviderClient('openai', apiKey);
    const response = await client.embed({
      text: body.text,
      metadata: body.metadata,
    });

    // Store embedding if nodeId provided
    if (body.nodeId) {
      await supabase
        .from('node_embeddings')
        .upsert({
          node_id: body.nodeId,
          embedding: response.embedding,
          content_hash: contentHash,
          tokens: response.tokens,
        });
    }

    // Log usage (in managed mode)
    if (AI_MODE === 'managed') {
      // Update usage
      await supabase.rpc('increment_ai_usage', {
        p_user_id: userId,
        p_tokens: response.tokens
      });

      // Log usage
      await supabase.from('ai_usage_logs').insert({
        user_id: userId,
        type: 'embed',
        provider: 'openai',
        model: 'text-embedding-3-small',
        prompt_tokens: response.tokens,
        completion_tokens: 0,
        total_tokens: response.tokens,
        estimated_cost: response.tokens * 0.0001 / 1000,
        metadata: body.metadata,
      });
    }

    return NextResponse.json({
      ...response,
      cached: false,
    });
  } catch (error) {
    console.error('Embed API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
