/**
 * AI System Configuration
 */

import { AIMode, AIProvider } from './types';

// Get AI mode from environment or default to BYOK for development
export const AI_MODE: AIMode = (process.env.NEXT_PUBLIC_AI_MODE as AIMode) || 'byok';

// Default provider
export const DEFAULT_PROVIDER: AIProvider = 'openai';

// API Keys (only used in managed mode on server-side)
export const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
export const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

// Rate limits and quotas by tier
export const QUOTA_LIMITS = {
  free: {
    monthlyTokens: 50000, // ~50 chat interactions or 500 embeddings
    requestsPerMinute: 5,
  },
  pro: {
    monthlyTokens: 1000000, // ~1000 chat interactions or 10000 embeddings
    requestsPerMinute: 20,
  },
  unlimited: {
    monthlyTokens: Infinity,
    requestsPerMinute: 100,
  },
};

// Cost per 1K tokens (for tracking)
export const COST_PER_1K_TOKENS = {
  'openai-gpt4': 0.03,
  'openai-gpt35': 0.002,
  'openai-embed': 0.0001,
  'anthropic-claude': 0.015,
};

// Model configurations
export const MODELS = {
  chat: {
    openai: 'gpt-3.5-turbo',
    anthropic: 'claude-3-5-sonnet-20241022',
  },
  embeddings: {
    openai: 'text-embedding-3-small',
  },
};

// Search configuration
export const SEARCH_CONFIG = {
  defaultLimit: 10,
  maxLimit: 50,
  similarityThreshold: 0.3, // Minimum similarity score to include in results
};

// Chat configuration
export const CHAT_CONFIG = {
  maxTokens: 2000,
  temperature: 0.7,
  systemPrompt: `You are a helpful AI assistant integrated into Noda OS, a personal knowledge management system.
Your role is to help users understand and navigate their notes, books, and knowledge base.
When answering questions, cite specific notes when relevant.
Be concise but thorough. Focus on helping users connect ideas and find information.`,
};
