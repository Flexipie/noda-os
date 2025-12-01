import type { ParsedCommand } from "../patterns";
import type { ExecutionContext, ExecutionResult } from "../executor";
import { fuzzySearchNodes } from "../search";

export async function executeDelete(
  command: ParsedCommand,
  context: ExecutionContext
): Promise<ExecutionResult> {
  const { target } = command;

  if (!target) {
    return {
      success: false,
      error: "No target specified for delete command",
    };
  }

  // Find the node by fuzzy search
  const results = fuzzySearchNodes(target, context.nodes, { limit: 1 });

  if (results.length === 0) {
    return {
      success: false,
      error: `Node not found: ${target}`,
    };
  }

  const nodeToDelete = results[0].node;

  // Return confirmation requirement
  return {
    success: true,
    requiresConfirmation: true,
    confirmationMessage: `Delete "${nodeToDelete.title}"? This cannot be undone.`,
    onConfirm: async () => {
      try {
        await context.deleteNode(nodeToDelete.id);
        return {
          success: true,
          message: `Deleted "${nodeToDelete.title}"`,
        };
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : "Failed to delete node",
        };
      }
    },
  };
}
