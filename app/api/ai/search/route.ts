import { NextRequest, NextResponse } from 'next/server';
import { AIProviderClient } from '@/lib/ai/provider';
import { SearchRequest, SearchResult } from '@/lib/ai/types';
import { AI_MODE, OPENAI_API_KEY, SEARCH_CONFIG } from '@/lib/ai/config';
import { createSupabaseServerClient, getCurrentUserId } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    console.log('[AI Search] Request received');
    const startTime = Date.now();
    const userId = await getCurrentUserId();
    console.log('[AI Search] User ID:', userId);
    const supabase = await createSupabaseServerClient();

    const body: SearchRequest & { apiKey?: string } = await request.json();
    console.log('[AI Search] Query:', body.query, 'Has API key:', !!body.apiKey);
    const limit = Math.min(body.limit || SEARCH_CONFIG.defaultLimit, SEARCH_CONFIG.maxLimit);

    // Determine API key based on mode
    let apiKey: string;

    if (AI_MODE === 'byok') {
      if (!body.apiKey) {
        return NextResponse.json(
          { error: 'API key required in BYOK mode' },
          { status: 400 }
        );
      }
      apiKey = body.apiKey;
    } else {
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

    // Generate embedding for search query
    const client = new AIProviderClient('openai', apiKey);
    const { embedding: queryEmbedding, tokens } = await client.embed({
      text: body.query,
    });
    console.log('[AI Search] Query embedding dimensions:', queryEmbedding.length);

    // Build SQL query with filters
    let query = supabase
      .from('node_embeddings')
      .select(`
        node_id,
        embedding,
        nodes!inner (
          id,
          title,
          content,
          type,
          tags,
          updated_at,
          user_id
        )
      `)
      .eq('nodes.user_id', userId);

    // Apply filters
    if (body.filters?.tags && body.filters.tags.length > 0) {
      query = query.contains('nodes.tags', body.filters.tags);
    }

    if (body.filters?.dateRange) {
      if (body.filters.dateRange.start) {
        query = query.gte('nodes.updated_at', body.filters.dateRange.start.toISOString());
      }
      if (body.filters.dateRange.end) {
        query = query.lte('nodes.updated_at', body.filters.dateRange.end.toISOString());
      }
    }

    const { data: embeddings, error: searchError } = await query;

    if (searchError) {
      console.error('[AI Search] Database error:', searchError);
      throw searchError;
    }

    console.log('[AI Search] Found embeddings:', embeddings?.length || 0);

    if (!embeddings || embeddings.length === 0) {
      console.log('[AI Search] No embeddings found, returning empty results');
      return NextResponse.json({
        results: [],
        query: body.query,
        processingTime: Date.now() - startTime,
      });
    }

    // Calculate cosine similarity for each result
    const results: SearchResult[] = embeddings
      .map((item: any) => {
        const node = item.nodes;

        // Parse embedding from pgvector string format to array
        let embeddingArray: number[];
        if (typeof item.embedding === 'string') {
          // Supabase returns pgvector as string "[0.1,0.2,...]"
          embeddingArray = JSON.parse(item.embedding);
        } else if (Array.isArray(item.embedding)) {
          embeddingArray = item.embedding;
        } else {
          console.error('[AI Search] Invalid embedding format for node:', node.id);
          return null;
        }

        if (embeddings.indexOf(item) === 0) {
          console.log('[AI Search] First stored embedding dimensions:', embeddingArray.length);
        }

        const similarity = cosineSimilarity(queryEmbedding, embeddingArray);

        return {
          nodeId: node.id,
          title: node.title,
          content: node.content || '',
          similarity,
          metadata: {
            type: node.type,
            tags: node.tags,
            updatedAt: node.updated_at,
          },
        };
      })
      .filter((result): result is SearchResult => result !== null)
      .sort((a, b) => b.similarity - a.similarity) // Sort first to see top scores
      .map((result, index) => {
        // Log top 3 similarity scores
        if (index < 3) {
          console.log(`[AI Search] Result ${index + 1}: "${result.title}" - similarity: ${result.similarity.toFixed(4)}`);
        }
        return result;
      })
      .filter((result) => result.similarity >= SEARCH_CONFIG.similarityThreshold)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);

    console.log('[AI Search] Returning', results.length, 'results');
    if (results.length > 0) {
      console.log('[AI Search] Top result similarity:', results[0].similarity);
    }

    // Log usage (in managed mode)
    if (AI_MODE === 'managed') {
      await supabase.rpc('increment_ai_usage', {
        p_user_id: userId,
        p_tokens: tokens
      });

      await supabase.from('ai_usage_logs').insert({
        user_id: userId,
        type: 'search',
        provider: 'openai',
        model: 'text-embedding-3-small',
        prompt_tokens: tokens,
        completion_tokens: 0,
        total_tokens: tokens,
        estimated_cost: tokens * 0.0001 / 1000,
        metadata: { query: body.query, results_count: results.length },
      });
    }

    return NextResponse.json({
      results,
      query: body.query,
      processingTime: Date.now() - startTime,
    });
  } catch (error) {
    console.error('Search API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}

// Cosine similarity helper
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have same length');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
