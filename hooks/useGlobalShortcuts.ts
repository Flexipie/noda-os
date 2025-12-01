"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import { ModuleService, CORE_MODULES } from "@/lib/modules/service";

/**
 * Hook to handle global keyboard shortcuts
 */
export function useGlobalShortcuts() {
  const { toggleCommandPalette, toggleQuickCapture, toggleAIChat, addNode, currentParentId, toggleZenMode } = useStore();
  const router = useRouter();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifier = isMac ? e.metaKey : e.ctrlKey;

      // Don't trigger shortcuts when typing in input/textarea
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        // Only allow Cmd+K and Cmd+J in inputs/textareas
        if (modifier && (e.key === 'k' || e.key === 'j')) {
          e.preventDefault();
          toggleCommandPalette();
        }
        return;
      }

      // Cmd/Ctrl + K or J: Toggle command palette
      if (modifier && (e.key === 'k' || e.key === 'j')) {
        e.preventDefault();
        toggleCommandPalette();
        return;
      }

      // Cmd/Ctrl + H: Quick capture
      if (modifier && e.key === 'h') {
        e.preventDefault();
        toggleQuickCapture();
        return;
      }

      // Cmd/Ctrl + Shift + A: AI Chat
      if (modifier && e.shiftKey && e.key === 'A') {
        e.preventDefault();
        toggleAIChat();
        return;
      }

      // Cmd/Ctrl + N: Create new note
      if (modifier && e.key === 'n') {
        e.preventDefault();
        createNewNote();
        return;
      }

      // Cmd/Ctrl + T: Create new todo
      if (modifier && e.key === 't') {
        e.preventDefault();
        createNewTodo();
        return;
      }

      // Cmd/Ctrl + F: Create new folder
      if (modifier && e.key === 'f') {
        e.preventDefault();
        createNewFolder();
        return;
      }

      // Cmd/Ctrl + Shift + H: Go to home
      if (modifier && e.shiftKey && e.key === 'h') {
        e.preventDefault();
        router.push('/');
        return;
      }

      // Cmd/Ctrl + \: Toggle zen mode
      if (modifier && e.key === '\\') {
        e.preventDefault();
        toggleZenMode();
        return;
      }

      // Module navigation shortcuts (Cmd/Ctrl + 1-9)
      if (modifier && e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        const moduleIndex = parseInt(e.key) - 1;
        const autoCreateModules = CORE_MODULES.filter(m => m.autoCreate);
        if (moduleIndex < autoCreateModules.length) {
          navigateToModule(autoCreateModules[moduleIndex].id);
        }
        return;
      }
    };

    const navigateToModule = async (moduleId: string) => {
      try {
        const moduleFolder = await ModuleService.getModuleFolder(moduleId);
        if (moduleFolder) {
          router.push(`/node/${moduleFolder.id}`);
        }
      } catch (error) {
        console.error('Failed to navigate to module:', error);
      }
    };

    const createNewNote = async () => {
      const newNote = await addNode({
        type: 'note',
        title: 'Untitled Note',
        content: '',
        parentId: currentParentId,
      });
      router.push(`/node/${newNote.id}`);
    };

    const createNewTodo = async () => {
      const newTodo = await addNode({
        type: 'todo',
        title: 'Untitled Todo',
        content: JSON.stringify({ items: [] }),
        parentId: currentParentId,
      });
      router.push(`/node/${newTodo.id}`);
    };

    const createNewFolder = async () => {
      const newFolder = await addNode({
        type: 'folder',
        title: 'Untitled Folder',
        parentId: currentParentId,
      });
      router.push(`/node/${newFolder.id}`);
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [toggleCommandPalette, toggleQuickCapture, toggleAIChat, addNode, currentParentId, router, toggleZenMode]);
}
