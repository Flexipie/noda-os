import type { ParsedCommand } from "../patterns";
import type { ExecutionContext, ExecutionResult } from "../executor";
import { fuzzySearchNodes } from "../search";

export async function executeTag(
  command: ParsedCommand,
  context: ExecutionContext
): Promise<ExecutionResult> {
  const { target, tags } = command;

  if (!target) {
    return {
      success: false,
      error: "No target specified for tag command",
    };
  }

  if (!tags || tags.length === 0) {
    return {
      success: false,
      error: "No tags specified",
    };
  }

  // Find the node to tag
  const results = fuzzySearchNodes(target, context.nodes, { limit: 1 });

  if (results.length === 0) {
    return {
      success: false,
      error: `Node not found: ${target}`,
    };
  }

  const nodeToTag = results[0].node;

  // Add tags to node (merge with existing tags)
  const existingTags = nodeToTag.tags || [];
  const newTags = tags.filter((tag) => !existingTags.includes(tag));
  const allTags = [...existingTags, ...newTags];

  try {
    await context.updateNode(nodeToTag.id, { tags: allTags });

    const tagText = tags.length === 1 ? `tag "${tags[0]}"` : `tags: ${tags.join(", ")}`;

    return {
      success: true,
      message: `Added ${tagText} to "${nodeToTag.title}"`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to tag node",
    };
  }
}
