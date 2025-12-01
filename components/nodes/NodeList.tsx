"use client";

import { Node } from "@/lib/types";
import { NodeListItem } from "./NodeListItem";

interface NodeListProps {
  nodes: Node[];
  onNodeSelect?: (node: Node) => void;
  emptyMessage?: string;
}

export function NodeList({
  nodes,
  onNodeSelect,
  emptyMessage = "No items found",
}: NodeListProps) {
  if (nodes.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {nodes.map((node) => (
        <NodeListItem key={node.id} node={node} onSelect={onNodeSelect} />
      ))}
    </div>
  );
}
