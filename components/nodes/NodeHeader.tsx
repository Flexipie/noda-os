"use client";

import { useState, useEffect } from "react";
import { Node } from "@/lib/types";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/useDebounce";
import { Pin, Archive, MoreVertical, FolderInput, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoveDialog } from "./MoveDialog";
import { useRouter } from "next/navigation";

interface NodeHeaderProps {
  node: Node;
}

export function NodeHeader({ node }: NodeHeaderProps) {
  const router = useRouter();
  const { togglePin, archiveNode, deleteNode, updateNode } = useStore();
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [title, setTitle] = useState(node.title);
  const debouncedTitle = useDebounce(title, 500);

  // Auto-save title when it changes
  useEffect(() => {
    if (debouncedTitle !== node.title) {
      updateNode(node.id, { title: debouncedTitle });
    }
  }, [debouncedTitle, node.id, node.title, updateNode]);

  const handleTogglePin = async () => {
    await togglePin(node.id);
  };

  const handleArchive = async () => {
    await archiveNode(node.id);
    router.push("/");
  };

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this item?")) {
      await deleteNode(node.id);
      router.push("/");
    }
  };

  return (
    <>
      <div className="flex items-center justify-between mb-4 pb-4 border-b">
        <div className="flex items-center gap-2 flex-1 mr-4">
          {node.isPinned && <Pin className="h-4 w-4 text-muted-foreground" />}
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled"
            className="text-2xl font-semibold border-none px-0 focus-visible:ring-0 bg-transparent shadow-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleTogglePin}
            className={node.isPinned ? "text-primary" : ""}
          >
            <Pin className="h-4 w-4 mr-1" />
            {node.isPinned ? "Unpin" : "Pin"}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setMoveDialogOpen(true)}>
                <FolderInput className="h-4 w-4 mr-2" />
                Move to...
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleArchive}>
                <Archive className="h-4 w-4 mr-2" />
                Archive
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleDelete}
                className="text-destructive"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <MoveDialog
        node={node}
        open={moveDialogOpen}
        onOpenChange={setMoveDialogOpen}
      />
    </>
  );
}
