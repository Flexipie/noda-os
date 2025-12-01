import type { ParsedCommand } from "../patterns";
import type { ExecutionContext, ExecutionResult } from "../executor";
import { fuzzySearchNodes } from "../search";

export async function executeArchive(
  command: ParsedCommand,
  context: ExecutionContext
): Promise<ExecutionResult> {
  const { target } = command;

  if (!target) {
    return {
      success: false,
      error: "No target specified for archive command",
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

  const nodeToArchive = results[0].node;

  // Archive the node
  try {
    await context.updateNode(nodeToArchive.id, { isArchived: true });

    return {
      success: true,
      message: `Archived "${nodeToArchive.title}"`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to archive node",
    };
  }
}
