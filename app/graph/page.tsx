"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ReactFlow,
  ReactFlowProvider,
  Node as FlowNode,
  Edge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Panel,
  BackgroundVariant,
  useReactFlow,
  Handle,
  Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useStore } from "@/lib/store";
import { Node } from "@/lib/types";
import { Folder, FileText, ArrowLeft, Home, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

// Custom node component
function CustomNode({ data }: { data: any }) {
  const router = useRouter();

  const handleClick = () => {
    router.push(`/node/${data.nodeId}`);
  };

  return (
    <>
      {/* Connection handles for tree layout - top for incoming, bottom for outgoing */}
      <Handle
        type="target"
        position={Position.Top}
        style={{ opacity: 0 }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ opacity: 0 }}
      />

      <div
        onClick={handleClick}
        className={`px-4 py-2 rounded-lg border-2 bg-background cursor-pointer transition-all hover:shadow-lg hover:scale-105 ${
          data.type === "folder" ? "border-primary" : "border-muted-foreground/50"
        }`}
        style={{
          minWidth: "150px",
        }}
      >
        <div className="flex items-center gap-2">
          {data.type === "folder" ? (
            <Folder className="h-4 w-4 text-primary" />
          ) : (
            <FileText className="h-4 w-4 text-muted-foreground" />
          )}
          <div className="font-medium text-sm truncate max-w-[120px]">
            {data.label}
          </div>
        </div>
        {data.tags && data.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {data.tags.slice(0, 2).map((tag: string) => (
              <Badge
                key={tag}
                variant="secondary"
                className="text-xs px-1 py-0"
              >
                #{tag}
              </Badge>
            ))}
            {data.tags.length > 2 && (
              <Badge variant="secondary" className="text-xs px-1 py-0">
                +{data.tags.length - 2}
              </Badge>
            )}
          </div>
        )}
      </div>
    </>
  );
}

const nodeTypes = {
  custom: CustomNode,
};

function GraphViewInner() {
  const router = useRouter();
  const { nodes: storeNodes } = useStore();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const { fitView } = useReactFlow();

  useEffect(() => {
    const activeNodes = storeNodes.filter((node) => !node.isArchived);

    // Hierarchical tree layout algorithm
    const HORIZONTAL_SPACING = 200; // Spacing between siblings
    const VERTICAL_SPACING = 150;   // Spacing between levels

    // Build hierarchy structure
    const nodeMap = new Map(activeNodes.map(n => [n.id, n]));
    const rootNodes = activeNodes.filter(n => !n.parentId);

    // Calculate depth for each node
    const depths = new Map<string, number>();
    const calculateDepth = (nodeId: string, depth = 0): number => {
      if (depths.has(nodeId)) return depths.get(nodeId)!;
      depths.set(nodeId, depth);
      const children = activeNodes.filter(n => n.parentId === nodeId);
      children.forEach(child => calculateDepth(child.id, depth + 1));
      return depth;
    };

    rootNodes.forEach(node => calculateDepth(node.id, 0));

    // Group nodes by level
    const levels = new Map<number, string[]>();
    depths.forEach((depth, nodeId) => {
      if (!levels.has(depth)) levels.set(depth, []);
      levels.get(depth)!.push(nodeId);
    });

    // Calculate subtree width for each node (for better spacing)
    const subtreeWidths = new Map<string, number>();
    const calculateSubtreeWidth = (nodeId: string): number => {
      if (subtreeWidths.has(nodeId)) return subtreeWidths.get(nodeId)!;

      const children = activeNodes.filter(n => n.parentId === nodeId);
      if (children.length === 0) {
        subtreeWidths.set(nodeId, 1);
        return 1;
      }

      const width = children.reduce((sum, child) => sum + calculateSubtreeWidth(child.id), 0);
      subtreeWidths.set(nodeId, width);
      return width;
    };

    rootNodes.forEach(node => calculateSubtreeWidth(node.id));

    // Position nodes using Walker's algorithm for tidy tree layout
    const positions = new Map<string, { x: number; y: number }>();

    // Calculate x-position for each node within its subtree
    const layoutSubtree = (nodeId: string, leftBound: number): number => {
      const children = activeNodes.filter(n => n.parentId === nodeId);
      const depth = depths.get(nodeId) ?? 0;

      if (children.length === 0) {
        // Leaf node - place at leftBound
        positions.set(nodeId, {
          x: leftBound,
          y: depth * VERTICAL_SPACING
        });
        return leftBound + HORIZONTAL_SPACING;
      }

      // Layout children first
      let childX = leftBound;
      const childPositions: number[] = [];

      children.forEach(child => {
        const childWidth = subtreeWidths.get(child.id) ?? 1;
        const childCenter = childX + (childWidth * HORIZONTAL_SPACING) / 2 - HORIZONTAL_SPACING / 2;
        childPositions.push(childCenter);
        childX = layoutSubtree(child.id, childX);
      });

      // Position parent at center of children
      const parentX = (childPositions[0] + childPositions[childPositions.length - 1]) / 2;
      positions.set(nodeId, {
        x: parentX,
        y: depth * VERTICAL_SPACING
      });

      return childX;
    };

    // Layout each root tree
    let currentX = 0;
    rootNodes.forEach(root => {
      const width = subtreeWidths.get(root.id) ?? 1;
      currentX = layoutSubtree(root.id, currentX);
      currentX += HORIZONTAL_SPACING * 2; // Extra spacing between root trees
    });

    // Center the entire graph
    const allX = Array.from(positions.values()).map(p => p.x);
    const minX = Math.min(...allX);
    const maxX = Math.max(...allX);
    const offsetX = -(minX + maxX) / 2;

    positions.forEach((pos, nodeId) => {
      pos.x += offsetX;
    });

    // Convert to React Flow nodes
    const flowNodes: FlowNode[] = activeNodes.map((node) => {
      const pos = positions.get(node.id) ?? { x: 0, y: 0 };

      return {
        id: node.id,
        type: "custom",
        position: { x: pos.x, y: pos.y },
        data: {
          label: node.title,
          type: node.type,
          nodeId: node.id,
          tags: node.tags,
        },
      };
    });

    // Create hierarchical edges (parent → child)
    const flowEdges: Edge[] = [];
    activeNodes.forEach((node) => {
      if (node.parentId) {
        flowEdges.push({
          id: `parent-${node.parentId}-${node.id}`,
          source: node.parentId,
          target: node.id,
          type: "smoothstep",
          animated: false,
          style: {
            stroke: "hsl(var(--primary))",
            strokeWidth: 2,
          },
        });
      }
    });

    setNodes(flowNodes);
    setEdges(flowEdges);
    setLoading(false);

    // Fit view after nodes are rendered
    setTimeout(() => {
      fitView({ padding: 0.2, duration: 300 });
    }, 0);
  }, [storeNodes, setNodes, setEdges, fitView]);

  const handleGoHome = () => {
    router.push("/");
  };

  const handleNodeClick = (nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (node) {
      fitView({
        nodes: [{ id: nodeId }],
        duration: 500,
        padding: 0.5,
        maxZoom: 1.5,
      });
    }
  };

  const filteredNodes = storeNodes
    .filter((node) => !node.isArchived)
    .filter((node) =>
      searchQuery.trim() === "" ||
      node.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => a.title.localeCompare(b.title));

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center">
        <div className="text-lg text-muted-foreground">Loading graph...</div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{
          type: "default",
        }}
        connectionMode="loose"
        elevateEdgesOnSelect={true}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="currentColor"
          className="opacity-30"
        />
        <Controls />
        <MiniMap
          nodeColor={(node) => {
            return node.data.type === "folder" ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))";
          }}
          className="bg-background border border-border"
        />
        <Panel position="top-left">
          <div className="flex flex-col gap-2 p-4 bg-background/95 backdrop-blur rounded-lg border border-border shadow-lg">
            <Button
              variant="outline"
              size="sm"
              onClick={handleGoHome}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>

            <div className="text-sm space-y-1">
              <div className="font-semibold flex items-center gap-2">
                <Home className="h-4 w-4 text-primary" />
                Hierarchical Tree
              </div>
              <div className="text-muted-foreground text-xs">
                {nodes.length} nodes, {edges.length} connections
              </div>
              <div className="text-muted-foreground text-xs italic">
                Root nodes at top, children below
              </div>
            </div>
          </div>
        </Panel>
        <Panel position="top-right">
          <div className="w-64 bg-background/95 backdrop-blur rounded-lg border border-border shadow-lg">
            <div className="p-3 border-b border-border">
              <div className="flex items-center gap-2 mb-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium text-sm">Find Node</span>
              </div>
              <Input
                type="text"
                placeholder="Search nodes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 text-sm"
              />
            </div>
            <ScrollArea className="h-80">
              <div className="p-2 space-y-1">
                {filteredNodes.length === 0 ? (
                  <div className="text-xs text-muted-foreground text-center py-4">
                    No nodes found
                  </div>
                ) : (
                  filteredNodes.map((node) => (
                    <button
                      key={node.id}
                      onClick={() => handleNodeClick(node.id)}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-accent text-left text-sm transition-colors"
                    >
                      {node.type === "folder" ? (
                        <Folder className="h-3 w-3 text-primary flex-shrink-0" />
                      ) : (
                        <FileText className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                      )}
                      <span className="truncate">{node.title}</span>
                    </button>
                  ))
                )}
              </div>
            </ScrollArea>
            <div className="p-2 border-t border-border text-xs text-muted-foreground">
              <div className="font-medium mb-1">Tips:</div>
              <ul className="space-y-0.5 list-disc list-inside">
                <li>Click to zoom to node</li>
                <li>Drag to pan view</li>
                <li>Scroll to zoom</li>
              </ul>
            </div>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

export default function GraphView() {
  return (
    <ReactFlowProvider>
      <GraphViewInner />
    </ReactFlowProvider>
  );
}