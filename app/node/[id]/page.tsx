"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MainPane } from "@/components/layout/MainPane";
import { DndProvider } from "@/components/dnd/DndProvider";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { NodeHeader } from "@/components/nodes/NodeHeader";
import { PageEditor } from "@/components/editors/PageEditor";
import { FolderEditor } from "@/components/editors/FolderEditor";
import { HabitsModuleView } from "@/components/habits/HabitsModuleView";
import { TodayModuleView } from "@/components/today/TodayModuleView";
import { SortableNodeList } from "@/components/nodes/SortableNodeList";
import { TagInput } from "@/components/tags/TagInput";
import { RelatedFilesPanel } from "@/components/tags/RelatedFilesPanel";
import { useStore } from "@/lib/store";
import { seedInitialData } from "@/lib/seed";
import { SortToolbar } from "@/components/folders/SortToolbar";
import { FilterChips } from "@/components/folders/FilterChips";
import { useMemo } from "react";

export default function NodePage() {
  const params = useParams();
  const nodeId = params.id as string;

  const { loadNodes, getNode, getChildren, updateNode, setCurrentParent, nodes } = useStore();

  // Initialize on mount
  useEffect(() => {
    async function init() {
      await seedInitialData();
      await loadNodes();
    }
    init();
  }, [loadNodes]);

  // Set current parent when viewing a folder
  useEffect(() => {
    const node = getNode(nodeId);
    if (node?.type === "folder") {
      setCurrentParent(nodeId);
    } else if (node) {
      setCurrentParent(node.parentId ?? null);
    }
    return () => setCurrentParent(null);
  }, [nodeId, getNode, setCurrentParent]);

  const node = getNode(nodeId);
  const children = node?.type === "folder" ? getChildren(nodeId) : [];

  // Get all unfiltered children for filter counts
  const allChildren = useMemo(
    () => node?.type === "folder"
      ? nodes.filter((n) => n.parentId === nodeId && !n.isArchived)
      : [],
    [nodes, nodeId, node?.type]
  );

  if (!node) {
    return (
      <DndProvider>
        <div className="flex h-screen overflow-hidden">
          <Sidebar />
          <div className="flex-1 flex flex-col">
            <TopBar />
            <MainPane>
              <div className="text-center py-12">
                <p className="text-muted-foreground">Node not found</p>
              </div>
            </MainPane>
          </div>
        </div>
      </DndProvider>
    );
  }

  const handleTagsChange = (tags: string[]) => {
    updateNode(nodeId, { tags });
  };

  // Check if this is a special module folder
  const isHabitsModule = node.type === "folder" && node.tags?.includes("module:habits");
  const isTodayModule = node.type === "folder" && node.tags?.includes("module:today");

  return (
    <DndProvider>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          <TopBar />
          <MainPane>
            <div className="max-w-4xl mx-auto w-full space-y-6">
              <NodeHeader node={node} />

              {/* Render based on node type */}
              {node.type === "file" && <PageEditor node={node} />}
              {node.type === "folder" && isHabitsModule && (
                <HabitsModuleView />
              )}
              {node.type === "folder" && isTodayModule && (
                <TodayModuleView folderId={nodeId} children={children} />
              )}
              {node.type === "folder" && !isHabitsModule && !isTodayModule && (
                <div className="space-y-4">
                  <FolderEditor node={node} childrenCount={children.length} />

                  {/* Sorting and Filtering Toolbar */}
                  <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between border-b pb-3">
                    <FilterChips folderId={nodeId} allNodes={allChildren} />
                    <SortToolbar folderId={nodeId} />
                  </div>

                  <SortableNodeList
                    nodes={children}
                    parentId={nodeId}
                    variant="minimalist"
                    emptyMessage="This folder is empty. Create a new item to get started!"
                  />
                </div>
              )}

              {/* Tags */}
              <div className="pt-4 border-t">
                <h3 className="text-sm font-medium mb-2">Tags</h3>
                <TagInput
                  tags={node.tags || []}
                  onChange={handleTagsChange}
                  placeholder="Add a tag..."
                  title={node.title}
                  content={node.content || ""}
                  enableAI={true}
                />
              </div>

              {/* Related Files by Tags */}
              {node.type === "file" && (
                <div className="pt-4 border-t">
                  <RelatedFilesPanel nodeId={nodeId} />
                </div>
              )}
            </div>
          </MainPane>
        </div>
      </div>
    </DndProvider>
  );
}
