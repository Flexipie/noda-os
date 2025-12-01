import type { Node } from '@/lib/types';

export interface SyncStatus {
  isSyncing: boolean;
  lastSyncAt: string | null;
  error: string | null;
}

export interface PushRequest {
  nodes: Node[];
}

export interface PullRequest {
  since?: string; // ISO timestamp
}

export interface PullResponse {
  nodes: Node[];
  timestamp: string;
}

export interface SyncConflict {
  nodeId: string;
  localNode: Node;
  remoteNode: Node;
  resolution: 'local' | 'remote';
}
