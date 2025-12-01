"use client";

import { useStore } from "@/lib/store";
import { FolderPrefs, Node } from "@/lib/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ArrowUpDown, Calendar, Type, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SortToolbarProps {
  folderId: string | null; // null for root
}

export function SortToolbar({ folderId }: SortToolbarProps) {
  const { getFolderPrefs, setFolderPrefs } = useStore();
  const prefs = getFolderPrefs(folderId || 'root');

  const sortOptions: Array<{
    value: FolderPrefs['sort'];
    label: string;
    icon: React.ReactNode;
  }> = [
    { value: 'updatedAt', label: 'Last Updated', icon: <Calendar className="h-4 w-4" /> },
    { value: 'title', label: 'Title (A-Z)', icon: <Type className="h-4 w-4" /> },
    { value: 'manual', label: 'Manual Order', icon: <GripVertical className="h-4 w-4" /> },
  ];

  const currentSort = sortOptions.find(opt => opt.value === prefs.sort) || sortOptions[0];

  const handleSortChange = (sort: FolderPrefs['sort']) => {
    setFolderPrefs(folderId || 'root', { ...prefs, sort });
  };

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-8 gap-2">
            {currentSort.icon}
            <span className="hidden sm:inline">{currentSort.label}</span>
            <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {sortOptions.map((option) => (
            <DropdownMenuItem
              key={option.value}
              onClick={() => handleSortChange(option.value)}
              className="gap-2"
            >
              {option.icon}
              <span>{option.label}</span>
              {prefs.sort === option.value && (
                <span className="ml-auto text-xs text-muted-foreground">✓</span>
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {prefs.sort === 'manual' && (
        <span className="text-xs text-muted-foreground">
          Drag to reorder
        </span>
      )}
    </div>
  );
}
