import { NextRequest, NextResponse } from 'next/server';
import { AIProviderClient } from '@/lib/ai/provider';
import { ChatRequest } from '@/lib/ai/types';
import { AI_MODE, OPENAI_API_KEY, ANTHROPIC_API_KEY, CHAT_CONFIG } from '@/lib/ai/config';
import { createSupabaseServerClient, getCurrentUserId } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const userId = await getCurrentUserId();
    const supabase = await createSupabaseServerClient();

    const body: ChatRequest & { apiKey?: string; provider?: 'openai' | 'anthropic' } = await request.json();

    // Determine API key based on mode
    let apiKey: string;
    let provider = body.provider || 'openai';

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
      apiKey = provider === 'openai' ? (OPENAI_API_KEY || '') : (ANTHROPIC_API_KEY || '');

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

    // Prepare messages with system prompt
    const messages = [
      { role: 'system' as const, content: CHAT_CONFIG.systemPrompt },
      ...body.messages
    ];

    // If context (note IDs) provided, fetch and include notes
    let contextContent = '';
    if (body.context && body.context.length > 0) {
      const { data: notes } = await supabase
        .from('nodes')
        .select('id, title, content, type')
        .in('id', body.context)
        .eq('user_id', userId);

      if (notes && notes.length > 0) {
        contextContent = '\n\n## Relevant Notes:\n\n' + notes
          .map(note => `### ${note.title}\n${note.content || ''}`)
          .join('\n\n');

        // Add context to the last user message
        const lastUserMessage = messages[messages.length - 1];
        if (lastUserMessage && lastUserMessage.role === 'user') {
          lastUserMessage.content += contextContent;
        }
      }
    }

    // Call AI provider
    const client = new AIProviderClient(provider, apiKey);
    const response = await client.chat({
      messages,
      maxTokens: body.maxTokens,
      temperature: body.temperature,
      context: body.context,
    });

    // Log usage (in managed mode)
    if (AI_MODE === 'managed') {
      // Update usage
      await supabase.rpc('increment_ai_usage', {
        p_user_id: userId,
        p_tokens: response.usage.totalTokens
      });

      // Log usage
      await supabase.from('ai_usage_logs').insert({
        user_id: userId,
        type: 'chat',
        provider,
        model: provider === 'openai' ? 'gpt-3.5-turbo' : 'claude-3-5-sonnet',
        prompt_tokens: response.usage.promptTokens,
        completion_tokens: response.usage.completionTokens,
        total_tokens: response.usage.totalTokens,
        estimated_cost: response.usage.totalTokens * 0.002 / 1000, // Rough estimate
      });
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
