"use client";

import { Node } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Pin, GripVertical, Folder, FileText, CheckSquare } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMemo } from "react";

interface MinimalistNodeListItemProps {
  node: Node;
  onSelect?: (node: Node) => void;
  sortable?: boolean;
}

// Helper to get the appropriate icon for the node type
const getNodeIcon = (type: Node["type"], className?: string) => {
  switch (type) {
    case "folder":
      return <Folder className={className} />;
    case "file":
      return <FileText className={className} />;
    default:
      return <FileText className={className} />;
  }
};

// Helper to calculate todo completion for subtle indication
const getTodoCompletion = (content: string): { completed: number; total: number; percentage: number } => {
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

export function MinimalistNodeListItem({ 
  node, 
  onSelect, 
  sortable = false 
}: MinimalistNodeListItemProps) {
  const router = useRouter();

  // Calculate todo completion for subtle visual indicator
  const todoCompletion = useMemo(() => {
    // Check if file content contains todo data structure
    if (node.type === "file" && node.content) {
      try {
        const content = JSON.parse(node.content);
        if (content.items && Array.isArray(content.items)) {
          return getTodoCompletion(node.content);
        }
      } catch {
        // Not a todo file
      }
    }
    return null;
  }, [node.type, node.content]);

  // Use sortable hook when in manual sort mode
  const sortableHook = useSortable({
    id: node.id,
    disabled: !sortable,
  });

  // Use regular drag/drop hooks when not in sortable mode
  const draggableHook = useDraggable({
    id: node.id,
    disabled: sortable,
  });

  const droppableHook = useDroppable({
    id: node.id,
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

  // Determine visual styling based on node type
  const getNodeStyling = () => {
    if (node.type === "folder") {
      return {
        bgClass: "hover:bg-blue-50/50 dark:hover:bg-blue-950/20",
        iconColor: "text-blue-600 dark:text-blue-400",
        fontWeight: "font-medium",
        borderAccent: "border-l-2 border-l-blue-200 dark:border-l-blue-800",
      };
    } else {
      return {
        bgClass: "hover:bg-accent/50",
        iconColor: "text-muted-foreground",
        fontWeight: "font-normal",
        borderAccent: "",
      };
    }
  };

  const styling = getNodeStyling();

  const itemContent = (
    <div className={cn(
      "flex items-center gap-3 px-3 py-1.5 rounded-md cursor-pointer group transition-all duration-150",
      styling.bgClass,
      styling.borderAccent,
      isDragging && "opacity-50"
    )}>
      {/* Drag handle - minimal and hidden by default */}
      <div
        {...attributes}
        {...listeners}
        className={cn(
          "cursor-grab active:cursor-grabbing transition-opacity",
          sortable ? "opacity-100" : "opacity-0 group-hover:opacity-50"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="h-3 w-3 text-muted-foreground" />
      </div>

      {/* Node Icon */}
      {getNodeIcon(node.type, cn("h-4 w-4", styling.iconColor))}

      {/* Content Area */}
      <div className="flex-1 min-w-0 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className={cn(
            "text-sm truncate",
            styling.fontWeight,
            todoCompletion?.percentage === 100 && "line-through text-muted-foreground"
          )}>
            {node.title}
          </span>
          
          {/* Minimal indicators */}
          <div className="flex items-center gap-1">
            {node.isPinned && (
              <Pin className="h-3 w-3 text-amber-500 dark:text-amber-400" />
            )}
            
            {/* Todo completion indicator - very subtle */}
            {todoCompletion && todoCompletion.total > 0 && (
              <span className="text-xs text-muted-foreground font-mono">
                {todoCompletion.completed}/{todoCompletion.total}
              </span>
            )}
          </div>
        </div>

        {/* Right side - minimal metadata */}
        <div className="flex items-center gap-2">
          {/* Single most important tag */}
          {node.tags && node.tags.length > 0 && (
            <Badge variant="outline" className="text-xs h-4 px-1.5 text-muted-foreground border-muted-foreground/20">
              #{node.tags[0]}
            </Badge>
          )}
          
          {/* Timestamp - only show on hover for files, always for folders */}
          <span className={cn(
            "text-xs text-muted-foreground font-mono",
            node.type === "folder" ? "opacity-100" : "opacity-0 group-hover:opacity-100 transition-opacity"
          )}>
            {formatDistanceToNow(new Date(node.updatedAt), { addSuffix: false })}
          </span>
        </div>
      </div>
    </div>
  );

  // In sortable mode, don't use drop ref
  if (sortable) {
    return (
      <div
        ref={setNodeRef}
        style={style}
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
        isOver && node.type === "folder" && "bg-blue-100/50 dark:bg-blue-950/50 ring-1 ring-blue-300 dark:ring-blue-700"
      )}
      onClick={handleClick}
    >
      <div ref={setNodeRef}>
        {itemContent}
      </div>
    </div>
  );
}