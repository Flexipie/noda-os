"use client";

import { useStore } from "@/lib/store";
import { Node } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { FileText, FolderIcon } from "lucide-react";
import { useMemo } from "react";

interface FilterChipsProps {
  folderId: string | null;
  allNodes: Node[]; // All unfiltered nodes for counting
}

export function FilterChips({ folderId, allNodes }: FilterChipsProps) {
  const { getFolderPrefs, setFolderPrefs } = useStore();
  const prefs = getFolderPrefs(folderId || 'root');

  const counts = useMemo(() => ({
    all: allNodes.length,
    file: allNodes.filter(n => n.type === 'file').length,
    folder: allNodes.filter(n => n.type === 'folder').length,
  }), [allNodes]);

  const currentFilter = prefs.filter?.type || null;

  const handleFilterChange = (type: Node['type'] | null) => {
    setFolderPrefs(folderId || 'root', {
      ...prefs,
      filter: type ? { ...prefs.filter, type } : { ...prefs.filter, type: undefined },
    });
  };

  const chipClasses = (active: boolean) =>
    `h-8 gap-1.5 ${active ? '' : 'bg-transparent hover:bg-accent/50'}`;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Button
        variant={currentFilter === null ? "default" : "ghost"}
        size="sm"
        className={chipClasses(currentFilter === null)}
        onClick={() => handleFilterChange(null)}
      >
        All
        <span className="text-xs opacity-70">({counts.all})</span>
      </Button>

      <Button
        variant={currentFilter === 'file' ? "default" : "ghost"}
        size="sm"
        className={chipClasses(currentFilter === 'file')}
        onClick={() => handleFilterChange('file')}
      >
        <FileText className="h-3.5 w-3.5" />
        Files
        <span className="text-xs opacity-70">({counts.file})</span>
      </Button>

      <Button
        variant={currentFilter === 'folder' ? "default" : "ghost"}
        size="sm"
        className={chipClasses(currentFilter === 'folder')}
        onClick={() => handleFilterChange('folder')}
      >
        <FolderIcon className="h-3.5 w-3.5" />
        Folders
        <span className="text-xs opacity-70">({counts.folder})</span>
      </Button>
    </div>
  );
}
