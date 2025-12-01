import type { ParsedCommand } from "../patterns";
import type { ExecutionContext, ExecutionResult } from "../executor";
import { fuzzySearchNodes, findFolderByPath } from "../search";

export async function executeMove(
  command: ParsedCommand,
  context: ExecutionContext
): Promise<ExecutionResult> {
  const { target, destination } = command;

  if (!target) {
    return {
      success: false,
      error: "No target specified for move command",
    };
  }

  if (!destination || destination.length === 0) {
    return {
      success: false,
      error: "No destination specified for move command",
    };
  }

  // Find the node to move
  const results = fuzzySearchNodes(target, context.nodes, { limit: 1 });

  if (results.length === 0) {
    return {
      success: false,
      error: `Node not found: ${target}`,
    };
  }

  const nodeToMove = results[0].node;

  // Find destination folder
  const destinationFolder = findFolderByPath(destination, context.nodes);

  if (!destinationFolder) {
    return {
      success: false,
      error: `Destination folder not found: ${destination.join(" / ")}`,
    };
  }

  // Check if trying to move into itself (for folders)
  if (nodeToMove.type === "folder" && nodeToMove.id === destinationFolder.id) {
    return {
      success: false,
      error: "Cannot move a folder into itself",
    };
  }

  // Move the node
  try {
    await context.moveNode(nodeToMove.id, destinationFolder.id);

    return {
      success: true,
      message: `Moved "${nodeToMove.title}" to ${destination.join(" / ")}`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to move node",
    };
  }
}
