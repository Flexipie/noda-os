"use client";

import { Node } from "@/lib/types";
import { NodeIcon } from "./NodeIcon";
import { Badge } from "@/components/ui/badge";
import { Pin, MoreHorizontal, GripVertical, Clock, CheckCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMemo } from "react";

interface NodeListItemProps {
  node: Node;
  onSelect?: (node: Node) => void;
  sortable?: boolean;
}

// Helper to calculate todo completion percentage
const getTodoProgress = (content: string): { completed: number; total: number; percentage: number } => {
  try {
    const todoData = JSON.parse(content);
    const items = todoData.items || [];
    const completed = items.filter((item: any) => item.done).length;
    const total = items.length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, total, percentage };
  } catch {
    return { completed: 0, total: 0, percentage: 0 };
  }
};

// Helper to extract content preview from rich text
const getContentPreview = (content: string, maxLength = 100): string => {
  try {
    // Try to parse as JSON (rich text content)
    const richText = JSON.parse(content);
    if (richText.type === "doc" && richText.content) {
      // Extract plain text from Tiptap content
      const extractText = (nodes: any[]): string => {
        return nodes.map(node => {
          if (node.type === "paragraph" && node.content) {
            return node.content.map((n: any) => n.text || "").join("");
          }
          return "";
        }).join(" ");
      };
      const text = extractText(richText.content);
      return text.length > maxLength ? text.slice(0, maxLength) + "..." : text;
    }
  } catch {
    // If not JSON, treat as plain text
    if (content && content.length > maxLength) {
      return content.slice(0, maxLength) + "...";
    }
  }
  return content || "";
};

export function NodeListItem({ node, onSelect, sortable = false }: NodeListItemProps) {
  const router = useRouter();

  // Calculate todo progress if applicable (check content structure instead of type)
  const todoProgress = useMemo(() => {
    if (node.type !== "file" || !node.content) return null;
    try {
      const parsed = JSON.parse(node.content);
      return parsed.items ? getTodoProgress(node.content) : null;
    } catch {
      return null;
    }
  }, [node.type, node.content]);

  // Get content preview for notes (check content structure instead of type)
  const contentPreview = useMemo(() => {
    if (node.type !== "file" || !node.content) return null;
    try {
      const parsed = JSON.parse(node.content);
      // If it's a todo file (has items array), don't show preview
      if (parsed.items) return null;
      // Otherwise show preview for rich text content
      return getContentPreview(node.content);
    } catch {
      return null;
    }
  }, [node.type, node.content]);

  // Use sortable hook when in manual sort mode
  const sortableHook = useSortable({
    id: node.id,
    disabled: !sortable,
  });

  // Use regular drag/drop hooks when not in sortable mode
  const draggableHook = useDraggable({
    id: `main-${node.id}`,
    disabled: sortable,
  });

  const droppableHook = useDroppable({
    id: `main-${node.id}`,
    disabled: sortable,
  });

  // Choose which hooks to use based on mode
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = sortable ? sortableHook : {
    attributes: draggableHook.attributes,
    listeners: draggableHook.listeners,
    setNodeRef: draggableHook.setNodeRef,
    transform: null,
    transition: null,
    isDragging: draggableHook.isDragging,
  };

  const { setNodeRef: setDropRef, isOver } = droppableHook;

  const handleClick = () => {
    if (onSelect) {
      onSelect(node);
    } else {
      router.push(`/node/${node.id}`);
    }
  };

  const style = sortable && transform ? {
    transform: CSS.Transform.toString(transform),
    transition,
  } : undefined;

  const itemContent = (
    <>
      {/* Drag handle - only visible when sortable or on hover */}
      <div
        {...attributes}
        {...listeners}
        className={cn(
          "cursor-grab active:cursor-grabbing transition-opacity",
          sortable ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
      <NodeIcon type={node.type} className="h-4 w-4 text-muted-foreground" />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium truncate">{node.title}</span>
          {node.isPinned && <Pin className="h-3 w-3 text-muted-foreground" />}
          
          {/* Todo Progress Indicator */}
          {todoProgress && todoProgress.total > 0 && (
            <div className="flex items-center gap-1">
              <CheckCircle className={cn(
                "h-3 w-3",
                todoProgress.percentage === 100 ? "text-green-500" : "text-muted-foreground"
              )} />
              <span className="text-xs text-muted-foreground">
                {todoProgress.completed}/{todoProgress.total}
              </span>
            </div>
          )}
        </div>

        {/* Content Preview for notes */}
        {contentPreview && (
          <div className="text-xs text-muted-foreground mt-1 truncate">
            {contentPreview}
          </div>
        )}

        {/* Tags and Progress Bar */}
        <div className="flex items-center gap-2 mt-1">
          {/* Progress Bar for todos */}
          {todoProgress && todoProgress.total > 0 && (
            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all duration-300",
                  todoProgress.percentage === 100 ? "bg-green-500" : "bg-primary"
                )}
                style={{ width: `${todoProgress.percentage}%` }}
              />
            </div>
          )}
          
          {/* Tags */}
          {node.tags && node.tags.length > 0 && (
            <div className="flex gap-1 flex-wrap">
              {node.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  #{tag}
                </Badge>
              ))}
              {node.tags.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{node.tags.length - 3}
                </Badge>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          <span>
            {formatDistanceToNow(new Date(node.updatedAt), { addSuffix: true })}
          </span>
        </div>
        <button className="opacity-0 group-hover:opacity-100 transition-opacity">
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>
    </>
  );

  // In sortable mode, don't use drop ref
  if (sortable) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent cursor-pointer group",
          isDragging && "opacity-50 z-50"
        )}
        onClick={handleClick}
      >
        {itemContent}
      </div>
    );
  }

  // In regular mode, use both drag and drop refs
  return (
    <div
      ref={setDropRef}
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent cursor-pointer group transition-all",
        isDragging && "opacity-50",
        isOver && node.type === "folder" && "bg-primary/10 ring-2 ring-primary shadow-md scale-[1.02]"
      )}
      onClick={handleClick}
    >
      <div ref={setNodeRef}>
        {itemContent}
      </div>
    </div>
  );
}
