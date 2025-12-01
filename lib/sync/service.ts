import { getAllNodes, batchUpdateNodes } from '@/lib/db';
import type { Node } from '@/lib/types';
import type { PushRequest, PullRequest, PullResponse, SyncStatus } from './types';
import { mergeNodes, getModifiedSince } from './utils';

/**
 * Sync service for coordinating local IndexedDB and remote Supabase
 */
export class SyncService {
  private lastSyncTimestamp: string | null = null;
  private isSyncing = false;

  /**
   * Push local changes to the server
   */
  async push(nodes?: Node[]): Promise<{ success: boolean; error?: string }> {
    try {
      // Get all local nodes if not provided
      const nodesToPush = nodes || (await getAllNodes());

      if (nodesToPush.length === 0) {
        return { success: true };
      }

      const request: PushRequest = { nodes: nodesToPush };

      const response = await fetch('/api/sync/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Push failed');
      }

      const result = await response.json();
      this.lastSyncTimestamp = result.timestamp;

      return { success: true };
    } catch (error) {
      console.error('Push error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Pull changes from the server and merge with local data
   */
  async pull(): Promise<{
    success: boolean;
    conflicts: number;
    error?: string;
  }> {
    try {
      const request: PullRequest = {
        since: this.lastSyncTimestamp || undefined,
      };

      const response = await fetch('/api/sync/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Pull failed');
      }

      const result: PullResponse = await response.json();
      const { nodes: remoteNodes, timestamp } = result;

      if (remoteNodes.length === 0) {
        this.lastSyncTimestamp = timestamp;
        return { success: true, conflicts: 0 };
      }

      // Get local nodes
      const localNodes = await getAllNodes();

      // Merge and resolve conflicts
      const { nodesToUpdate, conflicts } = mergeNodes(localNodes, remoteNodes);

      // Update local database
      if (nodesToUpdate.length > 0) {
        await batchUpdateNodes(nodesToUpdate);
      }

      this.lastSyncTimestamp = timestamp;

      return {
        success: true,
        conflicts: conflicts.length,
      };
    } catch (error) {
      console.error('Pull error:', error);
      return {
        success: false,
        conflicts: 0,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Perform a full bi-directional sync
   */
  async sync(): Promise<SyncStatus> {
    if (this.isSyncing) {
      return {
        isSyncing: true,
        lastSyncAt: this.lastSyncTimestamp,
        error: 'Sync already in progress',
      };
    }

    this.isSyncing = true;

    try {
      // 1. Push local changes
      const pushResult = await this.push();

      if (!pushResult.success) {
        throw new Error(pushResult.error || 'Push failed');
      }

      // 2. Pull remote changes
      const pullResult = await this.pull();

      if (!pullResult.success) {
        throw new Error(pullResult.error || 'Pull failed');
      }

      this.isSyncing = false;

      return {
        isSyncing: false,
        lastSyncAt: this.lastSyncTimestamp,
        error: null,
      };
    } catch (error) {
      this.isSyncing = false;

      return {
        isSyncing: false,
        lastSyncAt: this.lastSyncTimestamp,
        error: error instanceof Error ? error.message : 'Sync failed',
      };
    }
  }

  /**
   * Get the current sync status
   */
  getStatus(): SyncStatus {
    return {
      isSyncing: this.isSyncing,
      lastSyncAt: this.lastSyncTimestamp,
      error: null,
    };
  }

  /**
   * Reset sync state (useful for first-time setup)
   */
  reset(): void {
    this.lastSyncTimestamp = null;
    this.isSyncing = false;
  }

  /**
   * Seed the server with all local data (first-time sync)
   */
  async seedServer(): Promise<{ success: boolean; error?: string }> {
    try {
      const localNodes = await getAllNodes();

      if (localNodes.length === 0) {
        return { success: true };
      }

      const result = await this.push(localNodes);

      if (result.success) {
        // Mark as synced
        this.lastSyncTimestamp = new Date().toISOString();
      }

      return result;
    } catch (error) {
      console.error('Seed error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Seed failed',
      };
    }
  }
}

// Export singleton instance
export const syncService = new SyncService();
