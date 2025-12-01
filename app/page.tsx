"use client";

import { useEffect } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { MainPane } from "@/components/layout/MainPane";
import { SortableNodeList } from "@/components/nodes/SortableNodeList";
import { DndProvider } from "@/components/dnd/DndProvider";
import { useStore } from "@/lib/store";
import { seedInitialData } from "@/lib/seed";
import { SortToolbar } from "@/components/folders/SortToolbar";
import { FilterChips } from "@/components/folders/FilterChips";
import { useMemo, useState } from "react";
import { cleanupDuplicateModules } from "@/lib/cleanup-modules";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { loadNodes, getChildren, setCurrentParent, nodes } = useStore();
  const [showCleanup, setShowCleanup] = useState(true);

  // Make cleanup function available in console
  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as any).cleanupDuplicateModules = cleanupDuplicateModules;
    }
  }, []);

  // Initialize on mount
  useEffect(() => {
    async function init() {
      await seedInitialData();
      await loadNodes();
    }
    init();
  }, [loadNodes]);

  // Set current parent to null when on home
  useEffect(() => {
    setCurrentParent(null);
  }, [setCurrentParent]);

  const rootNodes = getChildren(null);

  // Get all unfiltered root nodes for filter counts
  const allRootNodes = useMemo(
    () => nodes.filter((n) => n.parentId === null && !n.isArchived),
    [nodes]
  );

  const handleCleanup = async () => {
    const result = await cleanupDuplicateModules();
    alert(`Cleanup complete!\nDeleted: ${result.deleted} duplicates\nKept: ${result.kept} modules`);
    setShowCleanup(false);
    // Reload to see changes
    window.location.reload();
  };

  return (
    <DndProvider>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          <TopBar />
          <MainPane>
            <div className="space-y-4">
              {/* Cleanup Banner */}
              {showCleanup && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="text-sm font-semibold text-yellow-800 dark:text-yellow-200">
                        Duplicate Modules Detected
                      </h3>
                      <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                        Multiple module folders found. Click to clean up and keep only the most recent versions.
                      </p>
                    </div>
                    <Button
                      onClick={handleCleanup}
                      size="sm"
                      className="ml-4"
                    >
                      Clean Up Now
                    </Button>
                  </div>
                </div>
              )}

              <div>
                <h1 className="text-3xl font-bold mb-2">Home</h1>
                <p className="text-muted-foreground">
                  Your personal workspace
                </p>
              </div>

              {/* Sorting and Filtering Toolbar */}
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between border-b pb-3">
                <FilterChips folderId={null} allNodes={allRootNodes} />
                <SortToolbar folderId={null} />
              </div>

              <SortableNodeList
                nodes={rootNodes}
                parentId={null}
                variant="minimalist"
                emptyMessage="No items. Create your first note, todo, or folder!"
              />
            </div>
          </MainPane>
        </div>
      </div>
    </DndProvider>
  );
}
