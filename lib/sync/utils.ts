import type { Node } from '@/lib/types';
import type { SyncConflict } from './types';

/**
 * Resolve conflicts using last-write-wins strategy
 * Compares updatedAt timestamps
 */
export function resolveConflict(
  localNode: Node,
  remoteNode: Node
): 'local' | 'remote' {
  const localTime = new Date(localNode.updatedAt).getTime();
  const remoteTime = new Date(remoteNode.updatedAt).getTime();

  return localTime > remoteTime ? 'local' : 'remote';
}

/**
 * Merge local and remote nodes
 * Returns the winning nodes based on last-write-wins
 */
export function mergeNodes(
  localNodes: Node[],
  remoteNodes: Node[]
): {
  nodesToUpdate: Node[];
  conflicts: SyncConflict[];
} {
  const conflicts: SyncConflict[] = [];
  const nodesToUpdate: Node[] = [];
  const localMap = new Map(localNodes.map((n) => [n.id, n]));
  const remoteMap = new Map(remoteNodes.map((n) => [n.id, n]));

  // Check for conflicts and resolve
  for (const [id, remoteNode] of remoteMap.entries()) {
    const localNode = localMap.get(id);

    if (localNode) {
      // Conflict: node exists in both
      const resolution = resolveConflict(localNode, remoteNode);
      conflicts.push({ nodeId: id, localNode, remoteNode, resolution });

      if (resolution === 'remote') {
        nodesToUpdate.push(remoteNode);
      }
      // If local wins, we don't need to update
    } else {
      // New remote node
      nodesToUpdate.push(remoteNode);
    }
  }

  return { nodesToUpdate, conflicts };
}

/**
 * Get nodes that have been modified since a timestamp
 */
export function getModifiedSince(nodes: Node[], since: string): Node[] {
  const sinceTime = new Date(since).getTime();
  return nodes.filter((node) => {
    const nodeTime = new Date(node.updatedAt).getTime();
    return nodeTime > sinceTime;
  });
}

/**
 * Validate that a node has all required fields for sync
 */
export function validateNode(node: Node): boolean {
  const validTypes = ['folder', 'file'];
  return !!(
    node.id &&
    node.type &&
    validTypes.includes(node.type) &&
    node.title &&
    node.createdAt &&
    node.updatedAt
  );
}
