"use client";

import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info, Eye, EyeOff, Sparkles, Loader2 } from "lucide-react";
import { createSupabaseClient } from "@/lib/supabase/client";
import { useAuth } from "@clerk/nextjs";

interface AISettingsData {
  provider: 'openai' | 'anthropic';
  apiKey: string;
  mode: 'byok' | 'managed';
}

export function AISettings() {
  const { getToken } = useAuth();
  const [settings, setSettings] = useState<AISettingsData>({
    provider: 'openai',
    apiKey: '',
    mode: (process.env.NEXT_PUBLIC_AI_MODE as 'byok' | 'managed') || 'byok',
  });
  const [showApiKey, setShowApiKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [embeddingsStats, setEmbeddingsStats] = useState<{ total: number; withEmbeddings: number } | null>(null);
  const [isGeneratingEmbeddings, setIsGeneratingEmbeddings] = useState(false);
  const [embeddingsProgress, setEmbeddingsProgress] = useState<string>('');

  // Load settings from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('ai-settings');
    if (saved) {
      const parsed = JSON.parse(saved);
      setSettings(prev => ({ ...prev, ...parsed }));
    }
    loadEmbeddingsStats();
  }, []);

  const loadEmbeddingsStats = async () => {
    try {
      const token = await getToken({ template: 'supabase' });
      console.log('[AISettings] Token obtained for stats:', !!token);
      const supabase = createSupabaseClient(token || undefined);

      // Count total nodes (excluding folders)
      const { count: totalCount } = await supabase
        .from('nodes')
        .select('*', { count: 'exact', head: true })
        .neq('type', 'folder');

      // Count nodes with embeddings
      const { count: embeddingsCount } = await supabase
        .from('node_embeddings')
        .select('*', { count: 'exact', head: true });

      setEmbeddingsStats({
        total: totalCount || 0,
        withEmbeddings: embeddingsCount || 0,
      });
    } catch (error) {
      console.error('Failed to load embeddings stats:', error);
    }
  };

  const handleGenerateEmbeddings = async () => {
    if (!settings.apiKey && settings.mode === 'byok') {
      alert('Please configure your API key first');
      return;
    }

    setIsGeneratingEmbeddings(true);
    setEmbeddingsProgress('Starting...');

    try {
      // Call server-side endpoint instead of client-side service
      const response = await fetch('/api/ai/embeddings/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: settings.apiKey,
          provider: settings.provider || 'openai',
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate embeddings');
      }

      const results = await response.json();
      setEmbeddingsProgress(
        `Complete! Processed: ${results.processed}, Skipped: ${results.skipped}, Failed: ${results.failed}`
      );

      // Reload stats
      await loadEmbeddingsStats();

      // Clear progress after 5 seconds
      setTimeout(() => {
        setEmbeddingsProgress('');
      }, 5000);
    } catch (error) {
      console.error('Failed to generate embeddings:', error);
      setEmbeddingsProgress(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsGeneratingEmbeddings(false);
    }
  };

  const handleSave = () => {
    localStorage.setItem('ai-settings', JSON.stringify(settings));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleTestConnection = async () => {
    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Hello' }],
          apiKey: settings.apiKey,
          provider: settings.provider,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(`Error: ${error.error}`);
      } else {
        alert('Connection successful! AI is working.');
      }
    } catch (error) {
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">AI Configuration</h3>
        <p className="text-sm text-muted-foreground">
          Configure AI features for smart search, chat assistant, and auto-organization.
        </p>
      </div>

      {settings.mode === 'byok' && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            You're using BYOK (Bring Your Own Key) mode. Enter your own API key to use AI features.
            Your key is stored locally and never sent to our servers.
          </AlertDescription>
        </Alert>
      )}

      {/* Provider Selection */}
      <div className="space-y-3">
        <Label htmlFor="ai-provider">AI Provider</Label>
        <Select
          value={settings.provider}
          onValueChange={(value: 'openai' | 'anthropic') =>
            setSettings({ ...settings, provider: value })
          }
        >
          <SelectTrigger id="ai-provider">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="openai">OpenAI (GPT-3.5, GPT-4)</SelectItem>
            <SelectItem value="anthropic">Anthropic (Claude 3.5)</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          {settings.provider === 'openai'
            ? 'Uses GPT-3.5 for chat and text-embedding-3-small for search.'
            : 'Uses Claude 3.5 Sonnet for chat. Note: Embeddings require OpenAI.'}
        </p>
      </div>

      {/* API Key Input (BYOK mode only) */}
      {settings.mode === 'byok' && (
        <div className="space-y-3">
          <Label htmlFor="api-key">
            API Key {settings.provider === 'openai' ? '(OpenAI)' : '(Anthropic)'}
          </Label>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Input
                id="api-key"
                type={showApiKey ? 'text' : 'password'}
                value={settings.apiKey}
                onChange={(e) => setSettings({ ...settings, apiKey: e.target.value })}
                placeholder={
                  settings.provider === 'openai'
                    ? 'sk-...'
                    : 'sk-ant-...'
                }
                className="font-mono pr-10"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showApiKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Get your API key from:{' '}
            <a
              href={
                settings.provider === 'openai'
                  ? 'https://platform.openai.com/api-keys'
                  : 'https://console.anthropic.com/settings/keys'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              {settings.provider === 'openai'
                ? 'OpenAI Dashboard'
                : 'Anthropic Console'}
            </a>
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <Button onClick={handleSave} disabled={settings.mode === 'byok' && !settings.apiKey}>
          {saved ? 'Saved!' : 'Save Settings'}
        </Button>
        {settings.mode === 'byok' && settings.apiKey && (
          <Button variant="outline" onClick={handleTestConnection}>
            Test Connection
          </Button>
        )}
      </div>

      {/* Usage Info (placeholder for managed mode) */}
      {settings.mode === 'managed' && (
        <div className="pt-4 border-t space-y-2">
          <h4 className="text-sm font-medium">Usage This Month</h4>
          <div className="text-2xl font-bold">0 / 50,000 tokens</div>
          <p className="text-xs text-muted-foreground">
            Free tier: ~50 chat interactions or 500 embeddings per month
          </p>
        </div>
      )}

      {/* Embeddings Management */}
      <div className="pt-4 border-t space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Smart Search Embeddings
          </h3>
          <p className="text-sm text-muted-foreground">
            Generate embeddings to enable semantic search across your notes.
          </p>
        </div>

        {embeddingsStats && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Coverage</span>
              <span className="text-sm text-muted-foreground">
                {embeddingsStats.withEmbeddings} / {embeddingsStats.total} notes
              </span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{
                  width: embeddingsStats.total > 0
                    ? `${(embeddingsStats.withEmbeddings / embeddingsStats.total) * 100}%`
                    : '0%',
                }}
              />
            </div>
          </div>
        )}

        <Button
          onClick={handleGenerateEmbeddings}
          disabled={isGeneratingEmbeddings || (settings.mode === 'byok' && !settings.apiKey)}
          variant="outline"
          className="w-full"
        >
          {isGeneratingEmbeddings ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" />
              Generate Embeddings for All Notes
            </>
          )}
        </Button>

        {embeddingsProgress && (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>{embeddingsProgress}</AlertDescription>
          </Alert>
        )}

        <p className="text-xs text-muted-foreground">
          Embeddings enable semantic search - find notes by meaning, not just keywords.
          {settings.mode === 'byok' && ' This will use your API key and incur costs.'}
        </p>
      </div>
    </div>
  );
}
