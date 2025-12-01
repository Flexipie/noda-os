"use client";

import { Node } from "@/lib/types";
import { NodeListItem } from "./NodeListItem";
import { MinimalistNodeListItem } from "./MinimalistNodeListItem";
import { SortableContext, verticalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { DndContext, DragEndEvent, DragStartEvent, DragOverlay, closestCenter } from "@dnd-kit/core";
import { useStore } from "@/lib/store";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";

interface SortableNodeListProps {
  nodes: Node[];
  parentId: string | null;
  onNodeSelect?: (node: Node) => void;
  emptyMessage?: string;
  variant?: "default" | "minimalist";
}

export function SortableNodeList({
  nodes,
  parentId,
  onNodeSelect,
  emptyMessage = "No items found",
  variant = "default",
}: SortableNodeListProps) {
  const { getFolderPrefs, updateNode } = useStore();
  const prefs = getFolderPrefs(parentId || 'root');
  const isManualSort = prefs.sort === 'manual';

  const [localNodes, setLocalNodes] = useState(nodes);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Keep local state in sync with prop changes
  useEffect(() => {
    setLocalNodes(nodes);
  }, [nodes]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    setActiveId(null);

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = localNodes.findIndex((n) => n.id === active.id);
    const newIndex = localNodes.findIndex((n) => n.id === over.id);

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    // Optimistically update local state
    const reorderedNodes = arrayMove(localNodes, oldIndex, newIndex);
    setLocalNodes(reorderedNodes);

    // Update orderIndex for all affected nodes
    try {
      await Promise.all(
        reorderedNodes.map((node, index) =>
          updateNode(node.id, { orderIndex: index })
        )
      );
    } catch (error) {
      console.error("Failed to update node order:", error);
      // Revert on error
      setLocalNodes(nodes);
    }
  };

  const activeNode = activeId ? localNodes.find(n => n.id === activeId) : null;

  if (nodes.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  // Choose which component to render based on variant
  const ListItemComponent = variant === "minimalist" ? MinimalistNodeListItem : NodeListItem;

  // If not in manual sort mode, render regular list
  if (!isManualSort) {
    return (
      <div className={variant === "minimalist" ? "space-y-0.5" : "space-y-1"}>
        {nodes.map((node) => (
          <ListItemComponent key={node.id} node={node} onSelect={onNodeSelect} />
        ))}
      </div>
    );
  }

  // In manual sort mode, render sortable list
  const nodeIds = localNodes.map(n => n.id);

  return (
    <DndContext
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={nodeIds} strategy={verticalListSortingStrategy}>
        <div className={variant === "minimalist" ? "space-y-0.5" : "space-y-1"}>
          {localNodes.map((node) => (
            <ListItemComponent
              key={node.id}
              node={node}
              onSelect={onNodeSelect}
              sortable={true}
            />
          ))}
        </div>
      </SortableContext>
      {typeof window !== 'undefined' && createPortal(
        <DragOverlay dropAnimation={null}>
          {activeNode && (
            <div className="opacity-90 shadow-2xl ring-2 ring-primary">
              <ListItemComponent node={activeNode} sortable={false} />
            </div>
          )}
        </DragOverlay>,
        document.body
      )}
    </DndContext>
  );
}
