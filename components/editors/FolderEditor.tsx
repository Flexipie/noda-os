"use client";

import { Node } from "@/lib/types";

interface FolderEditorProps {
  node: Node;
  childrenCount: number;
}

export function FolderEditor({ node, childrenCount }: FolderEditorProps) {
  return (
    <div>
      <p className="text-muted-foreground">
        {childrenCount} {childrenCount === 1 ? "item" : "items"}
      </p>
    </div>
  );
}
