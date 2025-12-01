import type { ParsedCommand } from "./patterns";
import type { Node } from "@/lib/types";
import { executeCreate } from "./executors/create";
import { executeDelete } from "./executors/delete";
import { executeNavigate } from "./executors/navigate";
import { executeMove } from "./executors/move";
import { executeTag } from "./executors/tag";
import { executeArchive } from "./executors/archive";

export interface ExecutionContext {
  nodes: Node[];
  currentFolderId: string | null;
  addNode: (node: Partial<Node>) => Promise<Node>;
  updateNode: (id: string, updates: Partial<Node>) => Promise<void>;
  deleteNode: (id: string) => Promise<void>;
  moveNode: (id: string, newParentId: string | null) => Promise<void>;
  navigate: (path: string) => void;
}

export interface ExecutionResult {
  success: boolean;
  message?: string;
  error?: string;
  nodeId?: string; // For create/navigate operations
  requiresConfirmation?: boolean;
  confirmationMessage?: string;
  onConfirm?: () => Promise<ExecutionResult>;
}

/**
 * Execute a parsed command
 */
export async function executeCommand(
  command: ParsedCommand,
  context: ExecutionContext
): Promise<ExecutionResult> {
  try {
    switch (command.action) {
      case "create":
        return await executeCreate(command, context);

      case "delete":
        return await executeDelete(command, context);

      case "navigate":
      case "open":
        return await executeNavigate(command, context);

      case "move":
        return await executeMove(command, context);

      case "tag":
        return await executeTag(command, context);

      case "archive":
        return await executeArchive(command, context);

      default:
        return {
          success: false,
          error: `Unknown action: ${command.action}`,
        };
    }
  } catch (error) {
    console.error("Error executing command:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
