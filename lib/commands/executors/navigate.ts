import type { ParsedCommand } from "../patterns";
import type { ExecutionContext, ExecutionResult } from "../executor";
import { findFolderByPath } from "../search";

export async function executeNavigate(
  command: ParsedCommand,
  context: ExecutionContext
): Promise<ExecutionResult> {
  const { location } = command;

  if (!location || location.length === 0) {
    return {
      success: false,
      error: "No location specified for navigation",
    };
  }

  // Special case: "Home" navigates to root
  if (location.length === 1 && location[0].toLowerCase() === "home") {
    context.navigate("/");
    return {
      success: true,
      message: "Navigated to Home",
    };
  }

  // Find folder by path
  const targetFolder = findFolderByPath(location, context.nodes);

  if (!targetFolder) {
    return {
      success: false,
      error: `Folder not found: ${location.join(" / ")}`,
    };
  }

  // Navigate to the folder
  context.navigate(`/node/${targetFolder.id}`);

  return {
    success: true,
    message: `Navigated to ${location.join(" / ")}`,
    nodeId: targetFolder.id,
  };
}
