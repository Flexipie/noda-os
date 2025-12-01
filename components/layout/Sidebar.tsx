"use client";

import React, { useEffect, useMemo, useCallback } from "react";
import { useStore } from "@/lib/store";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { FolderTree } from "@/components/folders/FolderTree";
import { NodeIcon } from "@/components/nodes/NodeIcon";
import { CORE_MODULES } from "@/lib/modules/service";
import {
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Archive,
  Home,
  Plus,
  LayoutDashboard,
  Settings,
  CheckSquare
} from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useDroppable, useDraggable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";

// Draggable Module Item Component
function ModuleItem({ module, moduleId, onClick, isActive }: {
  module: any;
  moduleId: string;
  onClick: () => void;
  isActive?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `sidebar-${module.id}`,
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent cursor-pointer transition-colors group",
        isDragging && "opacity-50",
        isActive && "bg-accent text-foreground"
      )}
      onClick={onClick}
    >
      <div
        className="w-0.5 h-4 rounded"
        style={{ backgroundColor: `${CORE_MODULES.find(m => m.id === moduleId)?.color || '#6B7280'}` }}
      />
      <span className="font-medium">{module.title}</span>
    </div>
  );
}

function SidebarComponent() {
  // Selective store subscriptions to prevent unnecessary re-renders
  const sidebarOpen = useStore(state => state.sidebarOpen);
  const toggleSidebar = useStore(state => state.toggleSidebar);
  const zenMode = useStore(state => state.zenMode);
  const getPinnedNodes = useStore(state => state.getPinnedNodes);
  const addNode = useStore(state => state.addNode);
  const nodes = useStore(state => state.nodes);
  const moduleFolders = useStore(state => state.moduleFolders);
  const loadModuleFolders = useStore(state => state.loadModuleFolders);

  const router = useRouter();
  const pathname = usePathname();

  const handleCreateModule = async () => {
    const moduleName = prompt("Enter module name:");
    if (!moduleName) return;

    const node = await addNode({
      type: "folder",
      title: moduleName,
      parentId: null,
      tags: [`module:custom-${Date.now()}`], // Custom module tag
    });
    router.push(`/node/${node.id}`);
  };

  const handleCreateFolder = async () => {
    const node = await addNode({
      type: "folder",
      title: "New Folder",
      parentId: null, // Root level folder
    });
    router.push(`/node/${node.id}`);
  };

  const { setNodeRef: setHomeDropRef, isOver: isHomeOver } = useDroppable({
    id: "home",
  });

  const { setNodeRef: setModulesSectionRef, isOver: isModulesSectionOver } = useDroppable({
    id: "modules-section",
  });

  const { setNodeRef: setFoldersSectionRef, isOver: isFoldersSectionOver } = useDroppable({
    id: "folders-section",
  });

  const pinnedNodes = getPinnedNodes();

  // Memoize root folders to prevent unnecessary recalculations
  const allRootFolders = useMemo(() =>
    nodes.filter(n => n.type === "folder" && n.parentId === null),
    [nodes]
  );

  const rootFolders = useMemo(() =>
    allRootFolders.filter((n) => n.type === "folder"),
    [allRootFolders]
  );

  // Load module folders from store on mount
  useEffect(() => {
    loadModuleFolders();
  }, [loadModuleFolders]);

  // Filter out module folders from regular folders (memoized)
  const regularFolders = useMemo(() =>
    rootFolders.filter(folder =>
      !moduleFolders.some(m => m.folder?.id === folder.id)
    ),
    [rootFolders, moduleFolders]
  );

  // Hide sidebar completely in zen mode
  if (zenMode) {
    return null;
  }

  if (!sidebarOpen) {
    return (
      <div className="w-12 border-r bg-muted/10 flex flex-col items-center py-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="mb-2"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="w-64 border-r bg-muted/10 flex flex-col">
      {/* Header */}
      <div className="p-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Noda OS</h2>
        <Button variant="ghost" size="icon" onClick={toggleSidebar}>
          <PanelLeftClose className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 px-3">
        {/* Pinned Section */}
        {pinnedNodes.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center gap-2 px-2 py-1 text-sm font-medium text-muted-foreground">
              <Pin className="h-3 w-3" />
              <span>Pinned</span>
            </div>
            <div className="space-y-1 mt-1">
              {pinnedNodes.map((node) => (
                <div
                  key={node.id}
                  className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent cursor-pointer"
                  onClick={() => router.push(`/node/${node.id}`)}
                >
                  <NodeIcon type={node.type} className="h-3 w-3" />
                  <span>{node.title}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <Separator className="my-2" />

        {/* Home Drop Zone */}
        <div className="mb-2 space-y-1">
          <div
            ref={setHomeDropRef}
            className={cn(
              "flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-muted-foreground cursor-pointer hover:bg-accent transition-all",
              isHomeOver && "bg-primary/10 ring-2 ring-primary shadow-md scale-105 text-foreground",
              pathname === "/" && "bg-accent text-foreground"
            )}
            onClick={() => router.push("/")}
          >
            <Home className={cn(
              "h-3 w-3",
              pathname === "/" && "text-foreground"
            )} />
            <span>Home</span>
          </div>

          <div
            className={cn(
              "flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-muted-foreground cursor-pointer hover:bg-accent transition-colors",
              pathname === "/dashboard" && "bg-accent text-foreground"
            )}
            onClick={() => router.push("/dashboard")}
          >
            <LayoutDashboard className={cn(
              "h-3 w-3",
              pathname === "/dashboard" && "text-foreground"
            )} />
            <span>Dashboard</span>
          </div>

          <div
            className={cn(
              "flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-muted-foreground cursor-pointer hover:bg-accent transition-colors",
              pathname === "/tasks" && "bg-accent text-foreground"
            )}
            onClick={() => router.push("/tasks")}
          >
            <CheckSquare className={cn(
              "h-3 w-3",
              pathname === "/tasks" && "text-foreground"
            )} />
            <span>Tasks</span>
          </div>
        </div>

        <Separator className="my-2" />

        {/* Modules Section */}
        <div className="mb-4">
          <div
            ref={setModulesSectionRef}
            className={cn(
              "px-2 py-1 text-sm font-medium text-muted-foreground flex items-center justify-between rounded-md transition-all",
              isModulesSectionOver && "bg-primary/10 ring-2 ring-primary shadow-md scale-105 text-foreground"
            )}
          >
            <span>Modules</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={handleCreateModule}
              title="Create new module"
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>
          {moduleFolders.length > 0 && (
            <div className="space-y-1 mt-1">
              {moduleFolders.map((module) => (
                <ModuleItem
                  key={module.folder.id}
                  module={module.folder}
                  moduleId={module.id}
                  onClick={() => router.push(`/node/${module.folder.id}`)}
                  isActive={pathname === `/node/${module.folder.id}`}
                />
              ))}
            </div>
          )}
        </div>

        <Separator className="my-2" />

        {/* Regular Folders Section */}
        <div className="mb-4">
          <div
            ref={setFoldersSectionRef}
            className={cn(
              "px-2 py-1 text-sm font-medium text-muted-foreground flex items-center justify-between rounded-md transition-all",
              isFoldersSectionOver && "bg-primary/10 ring-2 ring-primary shadow-md scale-105 text-foreground"
            )}
          >
            <span>Folders</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={handleCreateFolder}
              title="Create new folder"
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>
          {regularFolders.length > 0 && (
            <div className="mt-1">
              <FolderTree rootFolders={regularFolders} />
            </div>
          )}
        </div>

        <Separator className="my-2" />

        {/* Archive Link */}
        <div className="mb-2">
          <div className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent cursor-pointer text-muted-foreground">
            <Archive className="h-3 w-3" />
            <span>Archive</span>
          </div>
        </div>

        {/* Settings Link */}
        <div className="mb-4">
          <div
            className={cn(
              "flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent cursor-pointer text-muted-foreground transition-colors",
              pathname === "/settings" && "bg-accent text-foreground"
            )}
            onClick={() => router.push("/settings")}
          >
            <Settings className={cn(
              "h-3 w-3",
              pathname === "/settings" && "text-foreground"
            )} />
            <span>Settings</span>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}

// Memoize the Sidebar to prevent unnecessary re-renders
export const Sidebar = React.memo(SidebarComponent);
