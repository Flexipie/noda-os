import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient, getCurrentUserId } from '@/lib/supabase/server';
import { AIProviderClient } from '@/lib/ai/provider';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const userId = await getCurrentUserId();
    const supabase = await createSupabaseServerClient();
    const body = await request.json();
    const { apiKey, provider = 'openai' } = body;

    if (!apiKey) {
      return NextResponse.json({ error: 'API key required' }, { status: 400 });
    }

    // Get all nodes (except folders)
    const { data: nodes, error } = await supabase
      .from('nodes')
      .select('id, type, title, content, tags')
      .eq('user_id', userId)
      .neq('type', 'folder');

    if (error || !nodes) {
      console.error('Failed to fetch nodes:', error);
      return NextResponse.json({ error: 'Failed to fetch nodes' }, { status: 500 });
    }

    const results = { processed: 0, failed: 0, skipped: 0 };
    const client = new AIProviderClient(provider, apiKey);

    // Process each node
    for (const node of nodes) {
      try {
        // Extract text content
        const textParts: string[] = [];
        if (node.title) textParts.push(node.title);

        if (node.content) {
          if (node.type === 'note') {
            const plainText = node.content.replace(/<[^>]*>/g, '').trim();
            if (plainText) textParts.push(plainText);
          } else {
            textParts.push(node.content);
          }
        }

        if (node.tags && Array.isArray(node.tags)) {
          textParts.push(...node.tags);
        }

        let textContent = textParts.join('\n\n');

        // Skip if insufficient content
        if (!textContent || textContent.trim().length < 10) {
          results.skipped++;
          continue;
        }

        // Truncate if too large (OpenAI has 8192 token limit, ~4 chars per token)
        // Keep under 30k characters to stay well under the limit
        const MAX_CHARS = 30000;
        if (textContent.length > MAX_CHARS) {
          textContent = textContent.substring(0, MAX_CHARS) + '... [truncated]';
        }

        // Generate content hash
        const contentHash = crypto.createHash('sha256').update(textContent).digest('hex');

        // Check if embedding exists and is current
        const { data: existing } = await supabase
          .from('node_embeddings')
          .select('content_hash')
          .eq('node_id', node.id)
          .single();

        if (existing && existing.content_hash === contentHash) {
          results.skipped++;
          continue;
        }

        // Generate embedding
        const response = await client.embed({ text: textContent });

        // Convert embedding array to pgvector format string
        const embeddingString = `[${response.embedding.join(',')}]`;

        // Store in database
        await supabase.from('node_embeddings').upsert({
          node_id: node.id,
          embedding: embeddingString,
          content_hash: contentHash,
          tokens: response.tokens,
        });

        results.processed++;
      } catch (error) {
        console.error(`Failed to process node ${node.id}:`, error);
        results.failed++;
      }
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error('Generate embeddings error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
