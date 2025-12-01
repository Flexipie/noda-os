import type { Node } from "@/lib/types";
import {
  fuzzySearchNodes,
  fuzzySearchFolderPaths,
  getAllFolderPaths,
  getNodePath,
} from "./search";

export interface Suggestion {
  id: string;
  type: "command" | "node" | "folder" | "path";
  display: string; // What to show in UI
  completion: string; // What to insert when selected
  description?: string; // Additional context
  icon?: string; // Icon name for UI
}

/**
 * Get smart suggestions based on current input
 */
export function getSuggestions(
  input: string,
  allNodes: Node[],
  currentFolderId: string | null = null
): Suggestion[] {
  const trimmedInput = input.trim().toLowerCase();

  // Empty input - show common commands
  if (!trimmedInput) {
    return getCommonCommandSuggestions(currentFolderId);
  }

  // Check what type of command is being typed

  // Quick capture commands
  if (trimmedInput.startsWith("qn ") || trimmedInput.startsWith("quick note ")) {
    return getQuickNoteSuggestions(trimmedInput, allNodes, currentFolderId);
  }

  if (trimmedInput.startsWith("qt ") || trimmedInput.startsWith("quick todo ") || trimmedInput.startsWith("add todo ")) {
    return getQuickTodoSuggestions(trimmedInput, allNodes, currentFolderId);
  }

  if (trimmedInput.startsWith("create ")) {
    return getCreateSuggestions(trimmedInput, allNodes, currentFolderId);
  }

  if (trimmedInput.startsWith("delete ")) {
    return getDeleteSuggestions(trimmedInput, allNodes);
  }

  if (trimmedInput.startsWith("archive ")) {
    return getArchiveSuggestions(trimmedInput, allNodes);
  }

  if (trimmedInput.startsWith("go to ") || trimmedInput.startsWith("open ")) {
    return getNavigateSuggestions(trimmedInput, allNodes);
  }

  if (trimmedInput.startsWith("move ")) {
    return getMoveSuggestions(trimmedInput, allNodes);
  }

  if (trimmedInput.startsWith("tag ")) {
    return getTagSuggestions(trimmedInput, allNodes);
  }

  if (trimmedInput.startsWith("show ") || trimmedInput.startsWith("find ")) {
    return getShowSuggestions(trimmedInput, allNodes);
  }

  // No specific command - show action suggestions
  return getActionSuggestions(trimmedInput);
}

/**
 * Common commands when input is empty
 */
function getCommonCommandSuggestions(currentFolderId: string | null): Suggestion[] {
  const currentContext = currentFolderId ? " here" : "";

  return [
    {
      id: "quick-note",
      type: "command",
      display: "Quick note (qn)",
      completion: "qn ",
      description: "Create note with content",
      icon: "Zap",
    },
    {
      id: "quick-todo",
      type: "command",
      display: "Quick todo (qt)",
      completion: "qt ",
      description: "Create todo with tasks",
      icon: "Zap",
    },
    {
      id: "create-note",
      type: "command",
      display: `Create note${currentContext}`,
      completion: "create note",
      icon: "FileText",
    },
    {
      id: "create-todo",
      type: "command",
      display: `Create todo${currentContext}`,
      completion: "create todo",
      icon: "ListTodo",
    },
    {
      id: "create-folder",
      type: "command",
      display: `Create folder${currentContext}`,
      completion: "create folder",
      icon: "FolderPlus",
    },
    {
      id: "go-to",
      type: "command",
      display: "Go to...",
      completion: "go to ",
      icon: "Home",
    },
    {
      id: "delete",
      type: "command",
      display: "Delete...",
      completion: "delete ",
      icon: "Trash2",
    },
  ];
}

/**
 * Suggestions for "create" commands
 */
function getCreateSuggestions(
  input: string,
  allNodes: Node[],
  currentFolderId: string | null
): Suggestion[] {
  const afterCreate = input.substring(7); // After "create "

  // Just "create" - suggest types
  if (!afterCreate.trim()) {
    return [
      {
        id: "create-note",
        type: "command",
        display: "create note",
        completion: "create note",
        icon: "FileText",
      },
      {
        id: "create-todo",
        type: "command",
        display: "create todo",
        completion: "create todo",
        icon: "ListTodo",
      },
      {
        id: "create-folder",
        type: "command",
        display: "create folder",
        completion: "create folder",
        icon: "FolderPlus",
      },
    ];
  }

  // Has type - check if "in" is typed
  const hasIn = afterCreate.includes(" in ");

  if (!hasIn) {
    // Suggest adding location
    const type = afterCreate.trim();
    if (["note", "todo", "file", "folder"].includes(type)) {
      return [
        {
          id: `create-${type}-here`,
          type: "command",
          display: `create ${type} here`,
          completion: `create ${type}`,
          description: "Create in current folder",
          icon: type === "folder" ? "FolderPlus" : "FileText",
        },
        {
          id: `create-${type}-in`,
          type: "command",
          display: `create ${type} in...`,
          completion: `create ${type} in `,
          description: "Specify location",
          icon: "FolderInput",
        },
      ];
    }
  }

  // Has "in" - suggest folder paths
  const locationPart = afterCreate.split(" in ")[1];
  if (locationPart !== undefined) {
    return getFolderPathSuggestions(input, locationPart, allNodes);
  }

  return [];
}

/**
 * Suggestions for "delete" commands
 */
function getDeleteSuggestions(input: string, allNodes: Node[]): Suggestion[] {
  const afterDelete = input.substring(7).trim(); // After "delete "

  if (!afterDelete) {
    return [
      {
        id: "delete-prompt",
        type: "command",
        display: "Type name to delete...",
        completion: "delete ",
        icon: "Trash2",
      },
    ];
  }

  // Fuzzy search for nodes
  const results = fuzzySearchNodes(afterDelete, allNodes, { limit: 5 });

  return results.map((result, index) => ({
    id: `delete-${result.node.id}`,
    type: "node",
    display: result.node.title,
    completion: `delete ${result.node.title}`,
    description: `in ${result.path}`,
    icon: result.node.type === "folder" ? "Folder" : "FileText",
  }));
}

/**
 * Suggestions for "archive" commands
 */
function getArchiveSuggestions(input: string, allNodes: Node[]): Suggestion[] {
  const afterArchive = input.substring(8).trim(); // After "archive "

  if (!afterArchive) {
    return [
      {
        id: "archive-prompt",
        type: "command",
        display: "Type name to archive...",
        completion: "archive ",
        icon: "Archive",
      },
    ];
  }

  // Fuzzy search for nodes
  const results = fuzzySearchNodes(afterArchive, allNodes, { limit: 5 });

  return results.map((result) => ({
    id: `archive-${result.node.id}`,
    type: "node",
    display: result.node.title,
    completion: `archive ${result.node.title}`,
    description: `in ${result.path}`,
    icon: result.node.type === "folder" ? "Folder" : "FileText",
  }));
}

/**
 * Suggestions for "go to" / "open" commands
 */
function getNavigateSuggestions(input: string, allNodes: Node[]): Suggestion[] {
  const isGoTo = input.startsWith("go to ");
  const afterCommand = isGoTo ? input.substring(6).trim() : input.substring(5).trim();

  if (!afterCommand) {
    // Show home + top-level folders
    const topFolders = allNodes
      .filter((n) => n.type === "folder" && !n.parentId && !n.isArchived)
      .slice(0, 5);

    return [
      {
        id: "go-home",
        type: "folder",
        display: "Home",
        completion: "go to Home",
        icon: "Home",
      },
      ...topFolders.map((folder) => ({
        id: `go-${folder.id}`,
        type: "folder" as const,
        display: folder.title,
        completion: `go to ${folder.title}`,
        icon: "Folder",
      })),
    ];
  }

  // Fuzzy search folder paths
  const results = fuzzySearchFolderPaths(afterCommand, allNodes, { limit: 5 });

  return results.map((result) => ({
    id: `nav-${result.node.id}`,
    type: "path",
    display: result.path,
    completion: `go to ${result.path}`,
    icon: "Folder",
  }));
}

/**
 * Suggestions for "move" commands
 */
function getMoveSuggestions(input: string, allNodes: Node[]): Suggestion[] {
  const afterMove = input.substring(5).trim(); // After "move "

  if (!afterMove) {
    return [
      {
        id: "move-prompt",
        type: "command",
        display: "Type name to move...",
        completion: "move ",
        icon: "FolderInput",
      },
    ];
  }

  const hasTo = afterMove.includes(" to ");

  if (!hasTo) {
    // Suggest nodes to move
    const results = fuzzySearchNodes(afterMove, allNodes, { limit: 5 });

    return results.map((result) => ({
      id: `move-${result.node.id}`,
      type: "node",
      display: result.node.title,
      completion: `move ${result.node.title} to `,
      description: `in ${result.path}`,
      icon: result.node.type === "folder" ? "Folder" : "FileText",
    }));
  }

  // Has "to" - suggest destination folders
  const destinationPart = afterMove.split(" to ")[1];
  if (destinationPart !== undefined) {
    return getFolderPathSuggestions(input, destinationPart, allNodes);
  }

  return [];
}

/**
 * Suggestions for "tag" commands
 */
function getTagSuggestions(input: string, allNodes: Node[]): Suggestion[] {
  const afterTag = input.substring(4).trim(); // After "tag "

  if (!afterTag) {
    return [
      {
        id: "tag-prompt",
        type: "command",
        display: "Type name to tag...",
        completion: "tag ",
        icon: "Tag",
      },
    ];
  }

  const hasAs = afterTag.includes(" as ");

  if (!hasAs) {
    // Suggest nodes to tag
    const results = fuzzySearchNodes(afterTag, allNodes, { limit: 5 });

    return results.map((result) => ({
      id: `tag-${result.node.id}`,
      type: "node",
      display: result.node.title,
      completion: `tag ${result.node.title} as `,
      description: `in ${result.path}`,
      icon: result.node.type === "folder" ? "Folder" : "FileText",
    }));
  }

  // Has "as" - could suggest common tags, but for now just show prompt
  return [
    {
      id: "tag-name-prompt",
      type: "command",
      display: "Enter tag name...",
      completion: afterTag,
      icon: "Tag",
    },
  ];
}

/**
 * Suggestions for "show" / "find" commands
 */
function getShowSuggestions(input: string, allNodes: Node[]): Suggestion[] {
  return [
    {
      id: "show-todos",
      type: "command",
      display: "show todos in...",
      completion: "show todos in ",
      icon: "ListTodo",
    },
    {
      id: "show-notes",
      type: "command",
      display: "show notes in...",
      completion: "show notes in ",
      icon: "FileText",
    },
  ];
}

/**
 * Suggestions for partial action words
 */
function getActionSuggestions(input: string): Suggestion[] {
  const actions = [
    { word: "qn", display: "qn (quick note)", icon: "Zap" },
    { word: "qt", display: "qt (quick todo)", icon: "Zap" },
    { word: "quick note", display: "quick note", icon: "Zap" },
    { word: "quick todo", display: "quick todo", icon: "Zap" },
    { word: "create", display: "create", icon: "Plus" },
    { word: "delete", display: "delete", icon: "Trash2" },
    { word: "archive", display: "archive", icon: "Archive" },
    { word: "go to", display: "go to", icon: "Home" },
    { word: "open", display: "open", icon: "FolderOpen" },
    { word: "move", display: "move", icon: "FolderInput" },
    { word: "tag", display: "tag", icon: "Tag" },
    { word: "show", display: "show", icon: "Eye" },
    { word: "find", display: "find", icon: "Search" },
  ];

  return actions
    .filter((action) => action.word.startsWith(input))
    .map((action) => ({
      id: `action-${action.word}`,
      type: "command" as const,
      display: action.display,
      completion: `${action.word} `,
      icon: action.icon,
    }));
}

/**
 * Helper: Get folder path suggestions
 */
function getFolderPathSuggestions(
  fullInput: string,
  pathQuery: string,
  allNodes: Node[]
): Suggestion[] {
  if (!pathQuery.trim()) {
    // Show top-level folders
    const topFolders = allNodes
      .filter((n) => n.type === "folder" && !n.parentId && !n.isArchived)
      .slice(0, 5);

    return topFolders.map((folder) => {
      const newInput = fullInput.substring(0, fullInput.lastIndexOf(" in ") + 4) + folder.title;
      return {
        id: `folder-${folder.id}`,
        type: "folder" as const,
        display: folder.title,
        completion: newInput,
        icon: "Folder",
      };
    });
  }

  // If the path query contains "/" (nested path), only suggest exact or prefix matches
  // Don't fuzzy match partial segments as that breaks nested paths like "work/testfolder"
  const hasSlash = pathQuery.includes("/");

  if (hasSlash) {
    // For nested paths, only suggest folders that match the full path
    // Normalize both the query and paths for matching (remove spaces, lowercase)
    const normalizeForMatch = (str: string) => str.replace(/\s+/g, "").toLowerCase();
    const normalizedQuery = normalizeForMatch(pathQuery);

    // Don't suggest anything if the query is incomplete (ends with just a slash)
    if (pathQuery.trim().endsWith("/")) {
      return [];
    }

    const allPaths = getAllFolderPaths(allNodes);
    const matchingPaths = allPaths.filter((path) =>
      normalizeForMatch(path).includes(normalizedQuery)
    );

    return matchingPaths.slice(0, 5).map((path) => {
      const newInput = fullInput.substring(0, fullInput.lastIndexOf(" in ") + 4) + path;
      // Find the node for this path
      const pathParts = path.split(" / ");
      let currentParentId: string | null = null;
      let finalNode = null;

      for (const part of pathParts) {
        const node = allNodes.find(
          (n) =>
            n.type === "folder" &&
            n.title === part &&
            (n.parentId ?? null) === currentParentId
        );
        if (node) {
          currentParentId = node.id;
          finalNode = node;
        }
      }

      return {
        id: `folder-${finalNode?.id || path}`,
        type: "path" as const,
        display: path,
        completion: newInput,
        icon: "Folder",
      };
    });
  }

  // For single-level paths, use fuzzy search
  const results = fuzzySearchFolderPaths(pathQuery, allNodes, { limit: 5 });

  // If user typed a slash but we have no matches, return empty
  // This prevents suggesting partial paths when the user wants a nested path
  if (hasSlash && results.length === 0) {
    return [];
  }

  return results.map((result) => {
    const newInput = fullInput.substring(0, fullInput.lastIndexOf(" in ") + 4) + result.path;
    return {
      id: `folder-${result.node.id}`,
      type: "path" as const,
      display: result.path,
      completion: newInput,
      icon: "Folder",
    };
  });
}

/**
 * Suggestions for quick note commands
 */
function getQuickNoteSuggestions(
  input: string,
  allNodes: Node[],
  currentFolderId: string | null
): Suggestion[] {
  // Extract content after "qn " or "quick note "
  const afterCommand = input.startsWith("qn ")
    ? input.substring(3)
    : input.substring(11); // "quick note "

  // If content contains " in ", suggest folders
  if (afterCommand.includes(" in ")) {
    const parts = afterCommand.split(" in ");
    const locationPart = parts[1];
    return getFolderPathSuggestions(input, locationPart, allNodes);
  }

  // Otherwise, suggest adding a location
  if (afterCommand.trim().length > 0) {
    return [
      {
        id: "qn-here",
        type: "command",
        display: "Create here",
        completion: input,
        description: "Press Enter to create",
        icon: "Zap",
      },
      {
        id: "qn-in",
        type: "command",
        display: "Specify folder...",
        completion: `${input} in `,
        description: "Add location",
        icon: "FolderInput",
      },
    ];
  }

  // Just started typing - show example
  return [
    {
      id: "qn-example",
      type: "command",
      display: "Type your note content",
      completion: "qn ",
      description: "e.g., 'qn buy milk' or 'qn meeting notes in Work'",
      icon: "Zap",
    },
  ];
}

/**
 * Suggestions for quick todo commands
 */
function getQuickTodoSuggestions(
  input: string,
  allNodes: Node[],
  currentFolderId: string | null
): Suggestion[] {
  // Extract content after command
  let afterCommand: string;
  if (input.startsWith("qt ")) {
    afterCommand = input.substring(3);
  } else if (input.startsWith("quick todo ")) {
    afterCommand = input.substring(11);
  } else {
    afterCommand = input.substring(9); // "add todo "
  }

  // If content contains " in " or " to ", suggest folders
  if (afterCommand.includes(" in ") || afterCommand.includes(" to ")) {
    const parts = afterCommand.split(/ (?:in|to) /);
    const locationPart = parts[1];
    return getFolderPathSuggestions(input, locationPart, allNodes);
  }

  // Otherwise, suggest adding a location or creating
  if (afterCommand.trim().length > 0) {
    return [
      {
        id: "qt-here",
        type: "command",
        display: "Create here",
        completion: input,
        description: "Press Enter to create",
        icon: "Zap",
      },
      {
        id: "qt-in",
        type: "command",
        display: "Specify folder...",
        completion: `${input} in `,
        description: "Add location",
        icon: "FolderInput",
      },
    ];
  }

  // Just started typing - show example
  return [
    {
      id: "qt-example",
      type: "command",
      display: "Type your tasks",
      completion: "qt ",
      description: "e.g., 'qt buy milk, finish report' or 'qt review PR in Work'",
      icon: "Zap",
    },
  ];
}
