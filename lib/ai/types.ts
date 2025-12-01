/**
 * AI System Types
 * Supports both BYOK (Bring Your Own Key) and Managed modes
 */

export type AIMode = 'byok' | 'managed';

export type AIProvider = 'openai' | 'anthropic';

export interface AIConfig {
  mode: AIMode;
  provider: AIProvider;
  apiKey?: string; // Only for BYOK mode
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  context?: string[]; // Note IDs to include as context
  maxTokens?: number;
  temperature?: number;
}

export interface ChatResponse {
  message: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  sources?: string[]; // Note IDs that were used as context
}

export interface EmbedRequest {
  text: string;
  metadata?: Record<string, any>;
}

export interface EmbedResponse {
  embedding: number[];
  tokens: number;
}

export interface SearchRequest {
  query: string;
  limit?: number;
  filters?: {
    moduleId?: string;
    tags?: string[];
    dateRange?: {
      start: Date;
      end: Date;
    };
  };
}

export interface SearchResult {
  nodeId: string;
  title: string;
  content: string;
  similarity: number;
  metadata: {
    type: string;
    tags?: string[];
    updatedAt: string;
  };
}

export interface SearchResponse {
  results: SearchResult[];
  query: string;
  processingTime: number;
}

export interface AIUsage {
  userId: string;
  type: 'chat' | 'embed' | 'search';
  tokens: number;
  cost: number;
  timestamp: Date;
}

export interface AIQuota {
  userId: string;
  tier: 'free' | 'pro' | 'unlimited';
  monthlyLimit: number;
  currentUsage: number;
  resetDate: Date;
}
