import type { ParsedCommand } from "../patterns";
import type { ExecutionContext, ExecutionResult } from "../executor";
import { findFolderByPath } from "../search";

export async function executeCreate(
  command: ParsedCommand,
  context: ExecutionContext
): Promise<ExecutionResult> {
  const { type, location, content: inlineContent } = command;
  console.log("[executeCreate] Command:", { type, location, content: inlineContent });

  if (!type) {
    return {
      success: false,
      error: "No type specified for create command",
    };
  }

  // Determine parent folder
  let parentId: string | null = context.currentFolderId;
  console.log("[executeCreate] Initial parentId:", parentId);

  if (location && location.length > 0) {
    console.log("[executeCreate] Looking for location:", location);
    // Find folder by path
    const targetFolder = findFolderByPath(location, context.nodes);

    if (!targetFolder) {
      console.log("[executeCreate] Target folder not found!");
      return {
        success: false,
        error: `Folder not found: ${location.join(" / ")}`,
      };
    }

    console.log("[executeCreate] Found target folder:", targetFolder.id, targetFolder.title);
    parentId = targetFolder.id;
  }

  console.log("[executeCreate] Final parentId for creation:", parentId);

  // Determine title and content based on whether inline content was provided
  let title: string;
  let content: string;

  if (inlineContent && type === "file") {
    // Quick capture mode for files - use first line as title, full text as content
    const lines = inlineContent.split('\n');
    title = lines[0].substring(0, 50); // First line, max 50 chars
    content = inlineContent;
  } else {
    // Regular create mode or folder creation
    title = `Untitled ${type.charAt(0).toUpperCase() + type.slice(1)}`;
    content = "";
  }

  // Create the node
  try {
    const newNode = await context.addNode({
      type,
      title,
      parentId,
      content,
    });
    console.log("[executeCreate] Created node:", newNode.id, "with parentId:", parentId);

    const locationText = location && location.length > 0
      ? ` in ${location.join(" / ")}`
      : parentId
      ? " here"
      : " in Home";

    return {
      success: true,
      message: `Created ${type}${locationText}`,
      nodeId: newNode.id,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create node",
    };
  }
}
