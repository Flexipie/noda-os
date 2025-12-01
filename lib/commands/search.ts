import Fuse from "fuse.js";
import type { Node } from "@/lib/types";

export interface SearchResult {
  node: Node;
  score: number;
  path: string; // Full path for display (e.g., "Projects / Work / Meeting Notes")
}

/**
 * Get the full path of a node for display
 */
export function getNodePath(node: Node, allNodes: Node[]): string {
  const pathParts: string[] = [node.title];
  let currentId = node.parentId;

  while (currentId) {
    const parent = allNodes.find((n) => n.id === currentId);
    if (!parent) break;
    pathParts.unshift(parent.title);
    currentId = parent.parentId ?? null;
  }

  return pathParts.join(" / ");
}

/**
 * Find a folder by path
 */
export function findFolderByPath(
  path: string[],
  allNodes: Node[]
): Node | null {
  console.log("[findFolderByPath] Looking for path:", path);
  if (path.length === 0) return null;

  let currentParentId: string | null = null;

  for (const segment of path) {
    console.log(`[findFolderByPath] Looking for segment "${segment}" with parentId:`, currentParentId);
    const matchingNode = allNodes.find(
      (n) =>
        n.type === "folder" &&
        n.title.toLowerCase() === segment.toLowerCase() &&
        (n.parentId ?? null) === currentParentId
    );

    if (!matchingNode) {
      console.log(`[findFolderByPath] Segment "${segment}" not found!`);
      return null; // Path doesn't exist
    }

    console.log(`[findFolderByPath] Found segment "${segment}":`, matchingNode.id, matchingNode.title);
    currentParentId = matchingNode.id;
  }

  // Return the final folder in the path
  const result = allNodes.find((n) => n.id === currentParentId) || null;
  console.log("[findFolderByPath] Final result:", result?.id, result?.title);
  return result;
}

/**
 * Fuzzy search nodes by title
 */
export function fuzzySearchNodes(
  query: string,
  allNodes: Node[],
  options?: {
    type?: Node["type"]; // Filter by type
    limit?: number; // Max results
    includeArchived?: boolean;
  }
): SearchResult[] {
  const {
    type,
    limit = 10,
    includeArchived = false,
  } = options || {};

  // Filter nodes
  let filteredNodes = allNodes;

  if (type) {
    filteredNodes = filteredNodes.filter((n) => n.type === type);
  }

  if (!includeArchived) {
    filteredNodes = filteredNodes.filter((n) => !n.isArchived);
  }

  // Configure Fuse.js
  const fuse = new Fuse(filteredNodes, {
    keys: ["title"],
    threshold: 0.4, // 0 = perfect match, 1 = match anything
    includeScore: true,
    minMatchCharLength: 1,
  });

  // Search
  const results = fuse.search(query);

  // Convert to SearchResult format
  return results.slice(0, limit).map((result) => ({
    node: result.item,
    score: result.score || 0,
    path: getNodePath(result.item, allNodes),
  }));
}

/**
 * Fuzzy search folders by path
 * Example: "proj work" matches "Projects / Work"
 */
export function fuzzySearchFolderPaths(
  query: string,
  allNodes: Node[],
  options?: {
    limit?: number;
  }
): SearchResult[] {
  const { limit = 10 } = options || {};

  // Get all folders with their full paths
  const folders = allNodes
    .filter((n) => n.type === "folder" && !n.isArchived)
    .map((node) => ({
      node,
      path: getNodePath(node, allNodes),
    }));

  // Configure Fuse.js to search paths
  const fuse = new Fuse(folders, {
    keys: ["path"],
    threshold: 0.4,
    includeScore: true,
    minMatchCharLength: 1,
  });

  // Search
  const results = fuse.search(query);

  // Convert to SearchResult format
  return results.slice(0, limit).map((result) => ({
    node: result.item.node,
    score: result.score || 0,
    path: result.item.path,
  }));
}

/**
 * Get all possible folder paths for autocomplete
 */
export function getAllFolderPaths(allNodes: Node[]): string[] {
  return allNodes
    .filter((n) => n.type === "folder" && !n.isArchived)
    .map((node) => getNodePath(node, allNodes))
    .sort();
}
