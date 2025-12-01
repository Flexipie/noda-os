"use client";

import React from "react";
import { Node } from "@/lib/types";
import { NodeIcon } from "@/components/nodes/NodeIcon";
import { ChevronRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useRouter, usePathname } from "next/navigation";
import { useDroppable, useDraggable } from "@dnd-kit/core";

interface FolderTreeItemProps {
  folder: Node;
  level?: number;
}

const FolderTreeItem = React.memo(function FolderTreeItem({ folder, level = 0 }: FolderTreeItemProps) {
  const { getChildren, toggleFolderExpansion, isFolderExpanded } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const expanded = isFolderExpanded(folder.id);
  const isActive = pathname === `/node/${folder.id}`;

  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `sidebar-${folder.id}`,
  });

  const { attributes, listeners, setNodeRef: setDragRef, transform, isDragging } = useDraggable({
    id: `sidebar-${folder.id}`,
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  const setNodeRef = (node: HTMLElement | null) => {
    setDropRef(node);
    setDragRef(node);
  };

  const children = getChildren(folder.id);
  const folderChildren = children.filter((n) => n.type === "folder");
  const nonFolderChildren = children.filter((n) => n.type !== "folder");
  const hasChildren = children.length > 0;

  const handleFolderClick = () => {
    router.push(`/node/${folder.id}`);
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFolderExpansion(folder.id);
  };

  return (
    <div>
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        className={cn(
          "flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-accent cursor-pointer text-sm transition-all",
          level > 0 && "ml-4",
          isOver && "bg-primary/10 ring-2 ring-primary shadow-md scale-105",
          isDragging && "opacity-50",
          isActive && "bg-accent text-foreground"
        )}
        onClick={handleFolderClick}
      >
        {/* Always show chevron */}
        <button
          onClick={handleToggle}
          className="p-0.5 hover:bg-accent/50 rounded"
        >
          {expanded ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
        </button>
        <NodeIcon type="folder" className="h-3 w-3" />
        <span className="truncate">{folder.title}</span>
      </div>

      {expanded && (
        <div>
          {hasChildren ? (
            <>
              {/* Render non-folder children (notes, todos) */}
              {nonFolderChildren.map((child) => (
                <div
                  key={child.id}
                  className={cn(
                    "flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-accent cursor-pointer text-sm",
                    level > 0 && "ml-4"
                  )}
                  onClick={() => router.push(`/node/${child.id}`)}
                >
                  <div className="w-3 h-3" /> {/* Spacer for alignment */}
                  <NodeIcon type={child.type} className="h-3 w-3" />
                  <span className="truncate text-muted-foreground">{child.title}</span>
                </div>
              ))}

              {/* Render folder children recursively */}
              {folderChildren.map((child) => (
                <FolderTreeItem key={child.id} folder={child} level={level + 1} />
              ))}
            </>
          ) : (
            <div className={cn("px-2 py-1.5 text-xs text-muted-foreground", level > 0 && "ml-4")}>
              <span className="ml-8">Empty folder</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

interface FolderTreeProps {
  rootFolders: Node[];
}

function FolderTreeComponent({ rootFolders }: FolderTreeProps) {
  return (
    <div className="space-y-0.5">
      {rootFolders.map((folder) => (
        <FolderTreeItem key={folder.id} folder={folder} />
      ))}
    </div>
  );
}

export const FolderTree = React.memo(FolderTreeComponent);
