"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { ModuleService } from "@/lib/modules/service";
import { X, Plus, Hash } from "lucide-react";
import { cn } from "@/lib/utils";
import { AITagSuggestions } from "./AITagSuggestions";

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  content?: string; // For content-based suggestions
  moduleId?: string; // For module-specific suggestions
  title?: string; // For AI suggestions
  enableAI?: boolean; // Enable AI suggestions
}

// Common tag suggestions based on content patterns
const COMMON_TAGS = [
  "work", "personal", "idea", "urgent", "later", "important", "draft", "review",
  "meeting", "project", "research", "learning", "goal", "habit", "daily",
  "weekly", "monthly", "todo", "done", "progress", "blocked", "waiting"
];

// Module-specific tag suggestions
const MODULE_TAGS: Record<string, string[]> = {
  today: ["daily", "routine", "focus", "reflection", "journal"],
  projects: ["active", "planning", "blocked", "review", "milestone"],
  health: ["workout", "nutrition", "sleep", "mental", "tracking"],
  reading: ["book", "article", "notes", "quote", "review"],
  work: ["meeting", "project", "deadline", "review", "action"],
  knowledge: ["learning", "reference", "notes", "research", "concept"],
  inbox: ["process", "quick", "idea", "followup", "sort"]
};

export function TagInput({
  tags,
  onChange,
  placeholder = "Add tag...",
  content = "",
  moduleId,
  title = "",
  enableAI = false,
}: TagInputProps) {
  const [inputValue, setInputValue] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedSuggestion, setSelectedSuggestion] = useState(0);
  const { nodes } = useStore();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Generate smart suggestions based on content and context
  const generateSuggestions = (query: string = "") => {
    const allTags = new Set<string>();

    // Add existing tags from all nodes
    nodes.forEach(node => {
      node.tags?.forEach(tag => allTags.add(tag));
    });

    // Add module-specific suggestions
    if (moduleId && MODULE_TAGS[moduleId]) {
      MODULE_TAGS[moduleId].forEach(tag => allTags.add(tag));
    }

    // Add common tags
    COMMON_TAGS.forEach(tag => allTags.add(tag));

    // Add content-based suggestions
    if (content) {
      const contentLower = content.toLowerCase();
      if (contentLower.includes('meeting')) allTags.add('meeting');
      if (contentLower.includes('urgent') || contentLower.includes('asap')) allTags.add('urgent');
      if (contentLower.includes('idea') || contentLower.includes('think')) allTags.add('idea');
      if (contentLower.includes('work') || contentLower.includes('office')) allTags.add('work');
      if (contentLower.includes('personal') || contentLower.includes('life')) allTags.add('personal');
      if (contentLower.includes('goal') || contentLower.includes('target')) allTags.add('goal');
      if (contentLower.includes('learning') || contentLower.includes('study')) allTags.add('learning');
    }

    // Filter by query and exclude already selected tags
    const filtered = Array.from(allTags)
      .filter(tag => 
        !tags.includes(tag) && 
        (query === "" || tag.toLowerCase().includes(query.toLowerCase()))
      )
      .slice(0, 8); // Limit to 8 suggestions

    return filtered.sort();
  };

  // Update suggestions when input changes
  useEffect(() => {
    if (inputValue.length > 0 || showSuggestions) {
      const newSuggestions = generateSuggestions(inputValue);
      setSuggestions(newSuggestions);
      setSelectedSuggestion(0);
    }
  }, [inputValue, content, moduleId, tags, nodes, showSuggestions]);

  const addTag = (tagToAdd?: string) => {
    const tag = (tagToAdd || inputValue).trim();
    if (!tag) return;

    // Remove # if user typed it
    const cleanTag = tag.startsWith("#") ? tag.slice(1) : tag;

    if (!tags.includes(cleanTag)) {
      onChange([...tags, cleanTag]);
    }

    setInputValue("");
    setShowSuggestions(false);
  };

  const removeTag = (tagToRemove: string) => {
    onChange(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showSuggestions && suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedSuggestion(prev => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedSuggestion(prev => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
      } else if (e.key === "Tab" && suggestions.length > 0) {
        e.preventDefault();
        addTag(suggestions[selectedSuggestion]);
      }
    }

    if (e.key === "Enter") {
      e.preventDefault();
      if (showSuggestions && suggestions.length > 0) {
        addTag(suggestions[selectedSuggestion]);
      } else {
        addTag();
      }
    } else if (e.key === "Backspace" && !inputValue && tags.length > 0) {
      // Remove last tag if backspace on empty input
      onChange(tags.slice(0, -1));
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  return (
    <div className="space-y-2">
      {/* Display Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className="gap-1 cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
              onClick={() => router.push(`/tag/${encodeURIComponent(tag)}`)}
            >
              #{tag}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeTag(tag);
                }}
                className="ml-1 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="relative">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setShowSuggestions(true);
            }}
            onKeyDown={handleKeyDown}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => {
              // Delay hiding suggestions to allow clicking
              setTimeout(() => setShowSuggestions(false), 150);
            }}
            placeholder={placeholder}
            className="flex-1"
          />
          <Button onClick={() => addTag()} size="sm" variant="outline">
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {/* Suggestions Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div
            ref={suggestionsRef}
            className="absolute top-full left-0 right-12 z-50 mt-1 bg-background border rounded-md shadow-lg max-h-48 overflow-y-auto"
          >
            {suggestions.map((suggestion, index) => (
              <div
                key={suggestion}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-accent",
                  index === selectedSuggestion && "bg-accent"
                )}
                onClick={() => addTag(suggestion)}
              >
                <Hash className="h-3 w-3 text-muted-foreground" />
                <span>{suggestion}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Tag Suggestions */}
      {!inputValue && !showSuggestions && (
        <div className="flex flex-wrap gap-1">
          {generateSuggestions().slice(0, 5).map((tag) => (
            <Button
              key={tag}
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => addTag(tag)}
            >
              <Hash className="h-2 w-2 mr-1" />
              {tag}
            </Button>
          ))}
        </div>
      )}

      {/* AI Tag Suggestions */}
      {enableAI && (title || content) && (
        <AITagSuggestions
          title={title}
          content={content}
          existingTags={tags}
          onAddTag={addTag}
        />
      )}
    </div>
  );
}
