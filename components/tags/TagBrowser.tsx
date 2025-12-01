"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Tag, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function TagBrowser() {
  const router = useRouter();
  const { loadTags, getMostUsedTags, allTags, tagStats, loadingTags } = useStore();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    loadTags();
  }, [loadTags]);

  const topTags = getMostUsedTags(expanded ? 20 : 5);

  const handleTagClick = (tag: string) => {
    router.push(`/tag/${encodeURIComponent(tag)}`);
  };

  if (loadingTags) {
    return (
      <div className="text-xs text-muted-foreground p-2">Loading tags...</div>
    );
  }

  if (allTags.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Tag className="h-4 w-4" />
          <span>Tags</span>
          <Badge variant="secondary" className="text-xs">
            {allTags.length}
          </Badge>
        </div>
      </div>

      <div className="space-y-1">
        {topTags.map((tag) => {
          const count = tagStats.get(tag) || 0;
          return (
            <button
              key={tag}
              onClick={() => handleTagClick(tag)}
              className="w-full flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-accent text-sm group transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-muted-foreground">#</span>
                <span className="truncate">{tag}</span>
              </div>
              <Badge variant="secondary" className="text-xs flex-shrink-0">
                {count}
              </Badge>
            </button>
          );
        })}
      </div>

      {allTags.length > 5 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setExpanded(!expanded)}
          className="w-full justify-start text-xs text-muted-foreground"
        >
          <ChevronRight
            className={`h-3 w-3 mr-1 transition-transform ${
              expanded ? "rotate-90" : ""
            }`}
          />
          {expanded ? "Show less" : `Show all ${allTags.length} tags`}
        </Button>
      )}
    </div>
  );
}