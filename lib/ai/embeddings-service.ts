import { createSupabaseClient } from '@/lib/supabase/client';
import { AIProviderClient } from './provider';
import crypto from 'crypto';

/**
 * Background service for managing note embeddings
 */
export class EmbeddingsService {
  private static instance: EmbeddingsService;
  private isProcessing = false;
  private processingQueue: Set<string> = new Set();

  private constructor() {}

  static getInstance(): EmbeddingsService {
    if (!EmbeddingsService.instance) {
      EmbeddingsService.instance = new EmbeddingsService();
    }
    return EmbeddingsService.instance;
  }

  /**
   * Get AI settings from localStorage (for BYOK mode)
   */
  private getAISettings() {
    if (typeof window === 'undefined') return null;
    const saved = localStorage.getItem('ai-settings');
    if (saved) {
      return JSON.parse(saved);
    }
    return null;
  }

  /**
   * Generate a content hash for change detection
   */
  private generateContentHash(text: string): string {
    return crypto.createHash('sha256').update(text).digest('hex');
  }

  /**
   * Extract text content from a node for embedding
   */
  private extractTextContent(node: any): string {
    const parts: string[] = [];

    // Add title
    if (node.title) {
      parts.push(node.title);
    }

    // Add content based on type
    if (node.content) {
      if (node.type === 'note') {
        // For notes, strip HTML and get plain text
        const plainText = node.content.replace(/<[^>]*>/g, '').trim();
        if (plainText) {
          parts.push(plainText);
        }
      } else if (node.type === 'todo') {
        // For todos, extract item text
        try {
          const todoData = JSON.parse(node.content);
          if (todoData.items && Array.isArray(todoData.items)) {
            const itemTexts = todoData.items.map((item: any) => item.text).filter(Boolean);
            parts.push(...itemTexts);
          }
        } catch (e) {
          // If parsing fails, use raw content
          parts.push(node.content);
        }
      } else {
        parts.push(node.content);
      }
    }

    // Add tags
    if (node.tags && Array.isArray(node.tags)) {
      parts.push(...node.tags);
    }

    return parts.join('\n\n');
  }

  /**
   * Generate embedding for a single node
   */
  async generateEmbedding(nodeId: string): Promise<boolean> {
    if (this.processingQueue.has(nodeId)) {
      console.log(`[Embeddings] Already processing node ${nodeId}`);
      return false;
    }

    this.processingQueue.add(nodeId);

    try {
      const supabase = createSupabaseClient();

      // Get API key
      const settings = this.getAISettings();
      if (!settings?.apiKey) {
        console.warn('[Embeddings] No API key configured');
        return false;
      }

      // Fetch node data
      const { data: node, error: nodeError } = await supabase
        .from('nodes')
        .select('*')
        .eq('id', nodeId)
        .single();

      if (nodeError || !node) {
        console.error('[Embeddings] Failed to fetch node:', nodeError);
        return false;
      }

      // Skip folders (no content to embed)
      if (node.type === 'folder') {
        return false;
      }

      // Extract text content
      let textContent = this.extractTextContent(node);
      if (!textContent || textContent.trim().length < 10) {
        console.log(`[Embeddings] Insufficient content for node ${nodeId}`);
        return false;
      }

      // Truncate if too large (OpenAI has 8192 token limit, ~4 chars per token)
      const MAX_CHARS = 30000;
      if (textContent.length > MAX_CHARS) {
        textContent = textContent.substring(0, MAX_CHARS) + '... [truncated]';
      }

      // Generate content hash
      const contentHash = this.generateContentHash(textContent);

      // Check if embedding already exists and is up-to-date
      const { data: existing } = await supabase
        .from('node_embeddings')
        .select('content_hash')
        .eq('node_id', nodeId)
        .single();

      if (existing && existing.content_hash === contentHash) {
        console.log(`[Embeddings] Node ${nodeId} already has current embedding`);
        return true;
      }

      // Generate embedding
      console.log(`[Embeddings] Generating embedding for node ${nodeId}...`);
      const client = new AIProviderClient('openai', settings.apiKey);
      const response = await client.embed({ text: textContent });

      // Convert embedding array to pgvector format string
      const embeddingString = `[${response.embedding.join(',')}]`;

      // Store in database
      const { error: upsertError } = await supabase
        .from('node_embeddings')
        .upsert({
          node_id: nodeId,
          embedding: embeddingString,
          content_hash: contentHash,
          tokens: response.tokens,
        });

      if (upsertError) {
        console.error('[Embeddings] Failed to store embedding:', upsertError);
        return false;
      }

      console.log(`[Embeddings] Successfully generated embedding for node ${nodeId}`);
      return true;
    } catch (error) {
      console.error(`[Embeddings] Error generating embedding for node ${nodeId}:`, error);
      return false;
    } finally {
      this.processingQueue.delete(nodeId);
    }
  }

  /**
   * Process all nodes that need embeddings
   */
  async processAllNodes(sessionToken?: string): Promise<{ processed: number; failed: number; skipped: number }> {
    if (this.isProcessing) {
      console.log('[Embeddings] Already processing nodes');
      return { processed: 0, failed: 0, skipped: 0 };
    }

    this.isProcessing = true;
    const results = { processed: 0, failed: 0, skipped: 0 };

    try {
      console.log('[Embeddings] Session token present:', !!sessionToken);
      const supabase = createSupabaseClient(sessionToken);

      // Get all nodes (except folders)
      const { data: nodes, error } = await supabase
        .from('nodes')
        .select('id, type, title, content, tags, updated_at')
        .neq('type', 'folder')
        .order('updated_at', { ascending: false });

      if (error || !nodes) {
        console.error('[Embeddings] Failed to fetch nodes:', error);
        console.error('[Embeddings] Error details:', JSON.stringify(error));
        console.error('[Embeddings] Nodes returned:', nodes);
        return results;
      }

      console.log(`[Embeddings] Processing ${nodes.length} nodes...`);

      // Process nodes in batches to avoid rate limits
      const BATCH_SIZE = 5;
      const BATCH_DELAY = 2000; // 2 seconds between batches

      for (let i = 0; i < nodes.length; i += BATCH_SIZE) {
        const batch = nodes.slice(i, i + BATCH_SIZE);

        const batchPromises = batch.map(async (node) => {
          const success = await this.generateEmbedding(node.id);
          if (success === true) {
            results.processed++;
          } else if (success === false && this.processingQueue.size === 0) {
            // Only count as skipped if not in queue
            results.skipped++;
          }
        });

        await Promise.all(batchPromises);

        // Delay between batches to respect rate limits
        if (i + BATCH_SIZE < nodes.length) {
          await new Promise(resolve => setTimeout(resolve, BATCH_DELAY));
        }
      }

      console.log('[Embeddings] Processing complete:', results);
    } catch (error) {
      console.error('[Embeddings] Error processing nodes:', error);
    } finally {
      this.isProcessing = false;
    }

    return results;
  }

  /**
   * Check if embeddings are being processed
   */
  isCurrentlyProcessing(): boolean {
    return this.isProcessing || this.processingQueue.size > 0;
  }

  /**
   * Get processing status
   */
  getStatus(): { isProcessing: boolean; queueSize: number } {
    return {
      isProcessing: this.isProcessing,
      queueSize: this.processingQueue.size,
    };
  }
}

// Export singleton instance
export const embeddingsService = EmbeddingsService.getInstance();
