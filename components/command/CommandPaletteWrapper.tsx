"use client";

import { CommandPalette } from "./CommandPalette";
import { useGlobalShortcuts } from "@/hooks/useGlobalShortcuts";

/**
 * Wrapper component that sets up global keyboard shortcuts
 * and renders the command palette
 */
export function CommandPaletteWrapper() {
  useGlobalShortcuts();

  return <CommandPalette />;
}
