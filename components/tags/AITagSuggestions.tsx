"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, X, Loader2, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface AITagSuggestionsProps {
  title: string;
  content: string;
  existingTags: string[];
  onAddTag: (tag: string) => void;
  className?: string;
}

export function AITagSuggestions({
  title,
  content,
  existingTags,
  onAddTag,
  className,
}: AITagSuggestionsProps) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const fetchSuggestions = async () => {
    setLoading(true);
    setError(null);
    setDismissed(false);

    try {
      const response = await fetch("/api/ai/suggest-tags", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title, content }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch suggestions");
      }

      const data = await response.json();

      // Filter out existing tags from suggestions
      const newSuggestions = data.tags.filter(
        (tag: string) => !existingTags.includes(tag.toLowerCase())
      );

      setSuggestions(newSuggestions);
    } catch (err) {
      console.error("Error fetching AI tag suggestions:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch suggestions");
    } finally {
      setLoading(false);
    }
  };

  const handleAddTag = (tag: string) => {
    onAddTag(tag.toLowerCase());
    // Remove the added tag from suggestions
    setSuggestions(prev => prev.filter(t => t !== tag));
  };

  const handleDismiss = () => {
    setDismissed(true);
    setSuggestions([]);
  };

  // Don't show anything if dismissed and no suggestions
  if (dismissed && suggestions.length === 0) {
    return null;
  }

  return (
    <div className={cn("space-y-2", className)}>
      {/* Show button if no suggestions yet */}
      {suggestions.length === 0 && !loading && !dismissed && (
        <Button
          variant="outline"
          size="sm"
          onClick={fetchSuggestions}
          className="gap-2"
        >
          <Sparkles className="h-3 w-3" />
          Get AI tag suggestions
        </Button>
      )}

      {/* Loading state */}
      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" />
          Generating suggestions...
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Display suggestions */}
      {suggestions.length > 0 && !loading && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Sparkles className="h-3 w-3" />
              <span>AI Suggestions</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              className="h-6 px-2"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {suggestions.map((tag) => (
              <Badge
                key={tag}
                variant="outline"
                className="gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors border-primary/50"
                onClick={() => handleAddTag(tag)}
              >
                <Plus className="h-3 w-3" />
                #{tag}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
