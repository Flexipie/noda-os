"use client";

import { useEffect, useState } from "react";
import { Command } from "cmdk";
import { useStore } from "@/lib/store";
import {
  useActionCommands,
  useNodeCommands,
  useMoveCommands,
  filterCommands,
  groupCommandsByCategory,
} from "@/lib/commands/registry";
import { NodeIcon } from "@/components/nodes/NodeIcon";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ShortcutsModal } from "./ShortcutsModal";
import { SmartCommandInput } from "./SmartCommandInput";
import { parseCommand } from "@/lib/commands/parser";
import type { ExecutionResult } from "@/lib/commands/executor";
import { Sparkles, Loader2 } from "lucide-react";
import type { SearchResult } from "@/lib/ai/types";
import { useRouter } from "next/navigation";

export function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen } = useStore();
  const [search, setSearch] = useState("");
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [useSmartMode, setUseSmartMode] = useState(false);
  const [semanticResults, setSemanticResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const router = useRouter();

  const actionCommands = useActionCommands(() => {
    setCommandPaletteOpen(false);
    setShortcutsModalOpen(true);
  });
  const nodeCommands = useNodeCommands();
  const moveCommands = useMoveCommands();
  const allCommands = [...actionCommands, ...moveCommands, ...nodeCommands];

  // Filter commands based on search
  const filteredCommands = filterCommands(allCommands, search);
  const groupedCommands = groupCommandsByCategory(filteredCommands);

  // Close on Escape
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCommandPaletteOpen(false);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [setCommandPaletteOpen]);

  // Reset search when opening
  useEffect(() => {
    if (commandPaletteOpen) {
      setSearch("");
      setUseSmartMode(false);
      setSemanticResults([]);
      setIsSearching(false);
    }
  }, [commandPaletteOpen]);

  // Perform semantic search when query changes
  useEffect(() => {
    // Only search if query is long enough and not in smart mode
    if (search.length < 3 || useSmartMode) {
      setSemanticResults([]);
      return;
    }

    // Debounce the search
    const timeoutId = setTimeout(async () => {
      await performSemanticSearch(search);
    }, 500); // Wait 500ms after user stops typing

    return () => clearTimeout(timeoutId);
  }, [search, useSmartMode]);

  const performSemanticSearch = async (query: string) => {
    try {
      setIsSearching(true);

      // Get AI settings
      const saved = localStorage.getItem('ai-settings');
      if (!saved) {
        setSemanticResults([]);
        return;
      }

      const settings = JSON.parse(saved);
      if (!settings.apiKey) {
        setSemanticResults([]);
        return;
      }

      // Call search API
      const response = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          limit: 5,
          apiKey: settings.apiKey,
          provider: settings.provider || 'openai',
        }),
      });

      if (!response.ok) {
        console.error('Semantic search failed');
        setSemanticResults([]);
        return;
      }

      const data = await response.json();
      setSemanticResults(data.results || []);
    } catch (error) {
      console.error('Semantic search error:', error);
      setSemanticResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Detect smart mode based on input
  useEffect(() => {
    const smartKeywords = ["qn", "qt", "quick note", "quick todo", "add todo", "create", "delete", "archive", "go to", "open", "move", "tag", "show", "find"];
    const shouldUseSmartMode = smartKeywords.some((keyword) =>
      search.toLowerCase().startsWith(keyword)
    );
    setUseSmartMode(shouldUseSmartMode);
  }, [search]);

  const handleSelect = (action: () => void | Promise<void>) => {
    setCommandPaletteOpen(false);
    action();
  };

  const handleSmartExecute = (result: ExecutionResult) => {
    if (result.success && result.message) {
      // Could show a toast notification here
      console.log(result.message);
    } else if (result.error) {
      // Could show an error toast
      console.error(result.error);
      alert(result.error); // Simple alert for now
    }
  };

  if (!commandPaletteOpen) {
    return <ShortcutsModal open={shortcutsModalOpen} onOpenChange={setShortcutsModalOpen} />;
  }

  return (
    <>
      <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl">
          <Command
            className="rounded-lg border shadow-md bg-background"
            shouldFilter={false} // We're handling filtering ourselves
          >
          <div className="flex items-center border-b px-3">
            {useSmartMode ? (
              <SmartCommandInput
                value={search}
                onValueChange={setSearch}
                onExecute={handleSmartExecute}
                onClose={() => setCommandPaletteOpen(false)}
              />
            ) : (
              <Command.Input
                value={search}
                onValueChange={setSearch}
                placeholder="Type a command or search..."
                className="flex h-14 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                autoFocus
              />
            )}
          </div>

          {!useSmartMode && (
            <Command.List className="max-h-[400px] overflow-y-auto p-2">
              {filteredCommands.length === 0 && semanticResults.length === 0 && !isSearching && (
                <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
                  No results found.
                </Command.Empty>
              )}

              {/* Semantic Search Results */}
              {semanticResults.length > 0 && (
                <Command.Group
                  heading={
                    <div className="flex items-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      <span>AI Search Results</span>
                    </div>
                  }
                  className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
                >
                  {semanticResults.map((result, index) => (
                    <Command.Item
                      key={`semantic-${result.nodeId}-${index}`}
                      value={`semantic-${result.nodeId}`}
                      onSelect={() => {
                        setCommandPaletteOpen(false);
                        router.push(`/node/${result.nodeId}`);
                      }}
                      className={cn(
                        "relative flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-2 text-sm outline-none",
                        "data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                      )}
                    >
                      <NodeIcon type={result.metadata?.type || 'note'} className="h-4 w-4" />
                      <div className="flex-1 min-w-0">
                        <div className="truncate font-medium">{result.title}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {result.content?.substring(0, 80)}...
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">
                            {Math.round(result.similarity * 100)}% match
                          </span>
                          {result.metadata?.tags && result.metadata.tags.length > 0 && (
                            <div className="flex gap-1">
                              {result.metadata.tags.slice(0, 2).map((tag: string) => (
                                <Badge
                                  key={tag}
                                  variant="secondary"
                                  className="text-xs"
                                >
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

              {isSearching && (
                <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Searching with AI...
                </div>
              )}

            {/* Quick Actions */}
            {groupedCommands.quick.length > 0 && (
              <Command.Group
                heading="Quick Actions"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {groupedCommands.quick.map((cmd) => (
                  <Command.Item
                    key={cmd.id}
                    value={cmd.id}
                    onSelect={() => handleSelect(cmd.action)}
                    className={cn(
                      "relative flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-2 text-sm outline-none",
                      "data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                    )}
                  >
                    <cmd.icon className="h-4 w-4" />
                    <span>{cmd.label}</span>
                    {"shortcut" in cmd && cmd.shortcut && (
                      <span className="ml-auto text-xs text-muted-foreground">
                        {cmd.shortcut}
                      </span>
                    )}
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* Actions */}
            {groupedCommands.actions.length > 0 && (
              <Command.Group
                heading="Actions"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {groupedCommands.actions.map((cmd) => (
                  <Command.Item
                    key={cmd.id}
                    value={cmd.id}
                    onSelect={() => handleSelect(cmd.action)}
                    className={cn(
                      "relative flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-2 text-sm outline-none",
                      "data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                    )}
                  >
                    <cmd.icon className="h-4 w-4" />
                    <span>{cmd.label}</span>
                    {"shortcut" in cmd && cmd.shortcut && (
                      <span className="ml-auto text-xs text-muted-foreground">
                        {cmd.shortcut}
                      </span>
                    )}
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {/* Nodes */}
            {groupedCommands.nodes.length > 0 && (
              <Command.Group
                heading="Nodes"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {groupedCommands.nodes.slice(0, 10).map((cmd) => {
                  const nodeCmd = cmd as any;
                  return (
                    <Command.Item
                      key={cmd.id}
                      value={cmd.id}
                      onSelect={() => handleSelect(cmd.action)}
                      className={cn(
                        "relative flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-2 text-sm outline-none",
                        "data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                      )}
                    >
                      <NodeIcon type={nodeCmd.nodeType} className="h-4 w-4" />
                      <div className="flex-1 min-w-0">
                        <div className="truncate">{cmd.label}</div>
                        {nodeCmd.tags && nodeCmd.tags.length > 0 && (
                          <div className="flex gap-1 mt-1">
                            {nodeCmd.tags.slice(0, 2).map((tag: string) => (
                              <Badge
                                key={tag}
                                variant="secondary"
                                className="text-xs"
                              >
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </Command.Item>
                  );
                })}
                {groupedCommands.nodes.length > 10 && (
                  <div className="px-2 py-2 text-xs text-muted-foreground">
                    +{groupedCommands.nodes.length - 10} more nodes...
                  </div>
                )}
              </Command.Group>
            )}
          </Command.List>
          )}
        </Command>
        </div>
      </div>
      <ShortcutsModal open={shortcutsModalOpen} onOpenChange={setShortcutsModalOpen} />
    </>
  );
}
