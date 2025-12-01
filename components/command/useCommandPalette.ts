"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";

/**
 * Hook to handle global keyboard shortcuts for command palette
 */
export function useCommandPalette() {
  const { toggleCommandPalette } = useStore();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      // Cmd+K (Mac) or Ctrl+K (Windows/Linux)
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        toggleCommandPalette();
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [toggleCommandPalette]);
}
