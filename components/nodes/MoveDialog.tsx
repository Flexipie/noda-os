"use client";

import { useState } from "react";
import { Node } from "@/lib/types";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Folder, Home } from "lucide-react";

interface MoveDialogProps {
  node: Node;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MoveDialog({ node, open, onOpenChange }: MoveDialogProps) {
  const { getChildren, moveNode } = useStore();
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);

  // Get all folders recursively
  const getAllFolders = (parentId: string | null = null, level: number = 0): Array<{ folder: Node; level: number }> => {
    const children = getChildren(parentId);
    const folders = children.filter((n) => n.type === "folder" && n.id !== node.id);

    let result: Array<{ folder: Node; level: number }> = [];
    folders.forEach((folder) => {
      result.push({ folder, level });
      // Don't allow moving into self or descendants
      if (!isDescendant(node.id, folder.id)) {
        result = [...result, ...getAllFolders(folder.id, level + 1)];
      }
    });

    return result;
  };

  // Check if targetId is a descendant of sourceId
  const isDescendant = (sourceId: string, targetId: string): boolean => {
    const children = getChildren(sourceId);
    if (children.some((c) => c.id === targetId)) return true;
    return children.some((c) => c.type === "folder" && isDescendant(c.id, targetId));
  };

  const allFolders = getAllFolders();

  const handleMove = async () => {
    await moveNode(node.id, selectedFolderId);
    onOpenChange(false);
    setSelectedFolderId(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Move {node.title}</DialogTitle>
          <DialogDescription>
            Select a destination folder or choose Home to move to the root level.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[300px] pr-4">
          <div className="space-y-1">
            {/* Home / Root option */}
            <button
              onClick={() => setSelectedFolderId(null)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-accent ${
                selectedFolderId === null ? "bg-accent" : ""
              }`}
            >
              <Home className="h-4 w-4" />
              <span>Home</span>
            </button>

            {/* All folders */}
            {allFolders.map(({ folder, level }) => (
              <button
                key={folder.id}
                onClick={() => setSelectedFolderId(folder.id)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm hover:bg-accent ${
                  selectedFolderId === folder.id ? "bg-accent" : ""
                }`}
                style={{ paddingLeft: `${12 + level * 16}px` }}
              >
                <Folder className="h-4 w-4" />
                <span>{folder.title}</span>
              </button>
            ))}

            {allFolders.length === 0 && (
              <div className="text-center py-8 text-sm text-muted-foreground">
                No folders available. Create a folder first.
              </div>
            )}
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleMove}>Move Here</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
