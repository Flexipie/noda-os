/**
 * AI Provider Abstraction Layer
 * Handles both OpenAI and Anthropic APIs
 */

import {
  AIProvider,
  ChatRequest,
  ChatResponse,
  EmbedRequest,
  EmbedResponse,
} from './types';
import { MODELS, CHAT_CONFIG } from './config';

export class AIProviderClient {
  private provider: AIProvider;
  private apiKey: string;

  constructor(provider: AIProvider, apiKey: string) {
    this.provider = provider;
    this.apiKey = apiKey;
  }

  /**
   * Generate chat completion
   */
  async chat(request: ChatRequest): Promise<ChatResponse> {
    if (this.provider === 'openai') {
      return this.openAIChat(request);
    } else {
      return this.anthropicChat(request);
    }
  }

  /**
   * Generate embeddings for text
   */
  async embed(request: EmbedRequest): Promise<EmbedResponse> {
    if (this.provider === 'openai') {
      return this.openAIEmbed(request);
    } else {
      throw new Error('Anthropic does not support embeddings. Use OpenAI for embeddings.');
    }
  }

  /**
   * OpenAI Chat Completion
   */
  private async openAIChat(request: ChatRequest): Promise<ChatResponse> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: MODELS.chat.openai,
        messages: request.messages,
        max_tokens: request.maxTokens || CHAT_CONFIG.maxTokens,
        temperature: request.temperature || CHAT_CONFIG.temperature,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`OpenAI API Error: ${error.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();

    return {
      message: data.choices[0].message.content,
      usage: {
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens,
      },
      sources: request.context,
    };
  }

  /**
   * Anthropic Chat Completion (Claude)
   */
  private async anthropicChat(request: ChatRequest): Promise<ChatResponse> {
    // Separate system message from user/assistant messages
    const systemMessage = request.messages.find(m => m.role === 'system');
    const conversationMessages = request.messages.filter(m => m.role !== 'system');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODELS.chat.anthropic,
        max_tokens: request.maxTokens || CHAT_CONFIG.maxTokens,
        temperature: request.temperature || CHAT_CONFIG.temperature,
        system: systemMessage?.content || CHAT_CONFIG.systemPrompt,
        messages: conversationMessages.map(m => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.content,
        })),
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Anthropic API Error: ${error.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();

    return {
      message: data.content[0].text,
      usage: {
        promptTokens: data.usage.input_tokens,
        completionTokens: data.usage.output_tokens,
        totalTokens: data.usage.input_tokens + data.usage.output_tokens,
      },
      sources: request.context,
    };
  }

  /**
   * OpenAI Embeddings
   */
  private async openAIEmbed(request: EmbedRequest): Promise<EmbedResponse> {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: MODELS.embeddings.openai,
        input: request.text,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`OpenAI API Error: ${error.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();

    return {
      embedding: data.data[0].embedding,
      tokens: data.usage.total_tokens,
    };
  }
}

/**
 * Cosine similarity between two vectors
 */
export function cosineSimilarity(a: number[], b: number[]): number {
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
