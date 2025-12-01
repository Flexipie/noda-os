"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { ModuleService } from "@/lib/modules/service";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PlusIcon, ArrowRightIcon, XIcon } from "lucide-react";

export function QuickCaptureModal() {
  const { quickCaptureOpen, setQuickCaptureOpen, addNode, currentParentId } = useStore();
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  // Close on Escape
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setQuickCaptureOpen(false);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [setQuickCaptureOpen]);

  // Reset content when opening
  useEffect(() => {
    if (quickCaptureOpen) {
      setContent("");
    }
  }, [quickCaptureOpen]);

  // Handle keyboard shortcuts in textarea
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const modifier = isMac ? e.metaKey : e.ctrlKey;

    // Cmd/Ctrl + Enter: Save and stay
    if (modifier && e.key === 'Enter') {
      e.preventDefault();
      handleSaveAndStay();
      return;
    }

    // Cmd/Ctrl + Shift + Enter: Save and open
    if (modifier && e.shiftKey && e.key === 'Enter') {
      e.preventDefault();
      handleSaveAndOpen();
      return;
    }
  };

  const handleSaveAndStay = async () => {
    if (!content.trim()) return;
    
    setIsLoading(true);
    try {
      // Get inbox folder for quick capture
      const inboxFolder = await ModuleService.getModuleFolder("inbox");
      const parentId = inboxFolder?.id || currentParentId;

      await addNode({
        type: 'file',
        title: content.slice(0, 50) + (content.length > 50 ? '...' : ''),
        content: content,
        parentId: parentId,
        tags: ['quick-capture'],
      });
      setContent("");
      setQuickCaptureOpen(false);
    } catch (error) {
      console.error('Failed to create note:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveAndOpen = async () => {
    if (!content.trim()) return;
    
    setIsLoading(true);
    try {
      // Get inbox folder for quick capture
      const inboxFolder = await ModuleService.getModuleFolder("inbox");
      const parentId = inboxFolder?.id || currentParentId;

      const newNote = await addNode({
        type: 'file',
        title: content.slice(0, 50) + (content.length > 50 ? '...' : ''),
        content: content,
        parentId: parentId,
        tags: ['quick-capture'],
      });
      setQuickCaptureOpen(false);
      router.push(`/node/${newNote.id}`);
    } catch (error) {
      console.error('Failed to create note:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setQuickCaptureOpen(false);
  };

  if (!quickCaptureOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
      <div className="fixed left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/3 w-full max-w-lg">
        <div className="rounded-lg border shadow-lg bg-background p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <PlusIcon className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-medium">Quick Capture</h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="h-6 w-6 p-0"
            >
              <XIcon className="h-4 w-4" />
            </Button>
          </div>

          {/* Content Input */}
          <div className="mb-4">
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="What's on your mind? (⌘↵ to save, ⌘⇧↵ to save & open)"
              className="min-h-[100px] resize-none border-0 bg-muted/30 focus-visible:ring-0 focus-visible:ring-offset-0"
              autoFocus
              disabled={isLoading}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Button
                variant="default"
                size="sm"
                onClick={handleSaveAndStay}
                disabled={!content.trim() || isLoading}
                className="h-8"
              >
                <PlusIcon className="h-3 w-3 mr-1" />
                Save
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSaveAndOpen}
                disabled={!content.trim() || isLoading}
                className="h-8"
              >
                <ArrowRightIcon className="h-3 w-3 mr-1" />
                Save & Open
              </Button>
            </div>
            
            <div className="text-xs text-muted-foreground">
              <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                ⌘↵
              </kbd>
              {" "}save {" "}
              <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                ⌘⇧↵
              </kbd>
              {" "}open
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}