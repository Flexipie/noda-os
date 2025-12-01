import { LucideIcon } from "lucide-react";

/**
 * Command category types
 */
export type CommandCategory = "actions" | "nodes" | "quick";

/**
 * Base command definition
 */
export interface Command {
  id: string;
  label: string;
  icon: LucideIcon;
  category: CommandCategory;
  keywords?: string[]; // For fuzzy search
  action: () => void | Promise<void>;
  shortcut?: string; // e.g., "⌘N" or "Ctrl+N"
}

/**
 * Node command - represents a searchable node
 */
export interface NodeCommand {
  id: string;
  label: string;
  icon: LucideIcon;
  category: "nodes";
  nodeId: string;
  nodeType: "folder" | "page";
  tags?: string[];
  content?: string;
  action: () => void;
}

/**
 * Union type for all command types
 */
export type AnyCommand = Command | NodeCommand;
