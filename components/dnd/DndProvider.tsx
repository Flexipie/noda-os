"use client";

import { ReactNode } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { Node } from "@/lib/types";
import { NodeIcon } from "@/components/nodes/NodeIcon";

interface DndProviderProps {
  children: ReactNode;
}

export function DndProvider({ children }: DndProviderProps) {
  const { moveNode, getNode, updateNode } = useStore();
  const [activeNode, setActiveNode] = useState<Node | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px of movement before drag starts
      },
    })
  );

  // Helper to extract actual node ID from prefixed IDs
  const extractNodeId = (id: string): string => {
    if (id.startsWith('sidebar-')) return id.replace('sidebar-', '');
    if (id.startsWith('main-')) return id.replace('main-', '');
    return id;
  };

  const handleDragStart = (event: DragStartEvent) => {
    const fullId = event.active.id as string;
    const nodeId = extractNodeId(fullId);
    const node = getNode(nodeId);
    if (node) {
      setActiveNode(node);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    setActiveNode(null);

    if (!over) return;

    const fullDraggedId = active.id as string;
    const fullTargetId = over.id as string;

    // Extract actual node IDs from prefixed IDs
    const draggedNodeId = extractNodeId(fullDraggedId);
    const targetId = extractNodeId(fullTargetId);

    // Don't do anything if dropped on itself
    if (draggedNodeId === targetId) return;

    const draggedNode = getNode(draggedNodeId);

    // Special drop zones don't have prefixes, check the full ID
    const isSpecialZone = fullTargetId === "modules-section" ||
                          fullTargetId === "folders-section" ||
                          fullTargetId === "home";

    if (!draggedNode) return;

    // Handle dropping on special sections
    if (fullTargetId === "modules-section") {
      // Convert folder to module by adding module tag
      if (draggedNode.type === "folder") {
        const currentTags = draggedNode.tags || [];
        // Remove any existing module tags
        const nonModuleTags = currentTags.filter(tag => !tag.startsWith("module:"));
        // Add new custom module tag
        const newTags = [...nonModuleTags, `module:custom-${Date.now()}`];
        updateNode(draggedNodeId, { tags: newTags });
      }
      return;
    }

    if (fullTargetId === "folders-section") {
      // Convert module to regular folder by removing module tags
      if (draggedNode.type === "folder") {
        const currentTags = draggedNode.tags || [];
        const nonModuleTags = currentTags.filter(tag => !tag.startsWith("module:"));
        updateNode(draggedNodeId, { tags: nonModuleTags });
      }
      return;
    }

    // Handle dropping on "home" (root)
    if (fullTargetId === "home") {
      moveNode(draggedNodeId, null);
      return;
    }

    // For non-special zones, get the target node using extracted ID
    const targetNode = getNode(targetId);

    // If target is a folder, move into it
    if (targetNode?.type === "folder") {
      // Prevent moving a folder into itself or its descendants
      if (isDescendant(draggedNodeId, targetId)) {
        console.log("Cannot move a folder into itself or its descendants");
        return;
      }
      moveNode(draggedNodeId, targetId);
    } else if (targetNode) {
      // If target is a note/todo, move to the same parent as the target
      moveNode(draggedNodeId, targetNode.parentId ?? null);
    }
  };

  // Check if targetId is a descendant of sourceId
  const isDescendant = (sourceId: string, targetId: string): boolean => {
    if (sourceId === targetId) return true;

    const source = getNode(sourceId);
    if (!source || source.type !== "folder") return false;

    const target = getNode(targetId);
    if (!target) return false;

    let current: Node | undefined = target;
    while (current?.parentId) {
      if (current.parentId === sourceId) return true;
      current = getNode(current.parentId);
    }

    return false;
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      {children}
      <DragOverlay>
        {activeNode ? (
          <div className="flex items-center gap-2 px-4 py-3 bg-primary text-primary-foreground rounded-lg shadow-xl border-2 border-primary">
            <NodeIcon type={activeNode.type} className="h-5 w-5" />
            <span className="text-sm font-semibold">{activeNode.title}</span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
