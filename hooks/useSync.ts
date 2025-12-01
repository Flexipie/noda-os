"use client";

import { useEffect, useRef } from 'react';
import { useUser } from '@clerk/nextjs';
import { useStore } from '@/lib/store';
import { syncService } from '@/lib/sync/service';

const SYNC_INTERVAL = 10000; // 10 seconds

/**
 * Hook to automatically sync data with the server
 * Runs every 10 seconds and when network reconnects
 */
export function useSync() {
  const { isSignedIn, isLoaded } = useUser();
  const { startSync, finishSync, loadNodes } = useStore();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const hasSyncedRef = useRef(false);

  const performSync = async () => {
    if (!isSignedIn) return;

    try {
      startSync();
      const status = await syncService.sync();

      if (status.error) {
        console.error('Sync error:', status.error);
        finishSync(status.error);
      } else {
        finishSync();
        // Reload nodes to reflect any changes from server
        await loadNodes();
      }
    } catch (error) {
      console.error('Sync failed:', error);
      finishSync(error instanceof Error ? error.message : 'Unknown error');
    }
  };

  const performInitialSeeding = async () => {
    if (!isSignedIn || hasSyncedRef.current) return;

    try {
      startSync();
      console.log('Performing initial seed...');
      const result = await syncService.seedServer();

      if (result.success) {
        console.log('Initial seed complete');
        hasSyncedRef.current = true;
        finishSync();
      } else {
        console.error('Initial seed failed:', result.error);
        finishSync(result.error);
      }
    } catch (error) {
      console.error('Seeding failed:', error);
      finishSync(error instanceof Error ? error.message : 'Seeding failed');
    }
  };

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn) {
      // Perform initial seeding on first login
      performInitialSeeding();

      // Set up periodic sync
      intervalRef.current = setInterval(performSync, SYNC_INTERVAL);

      // Sync when coming back online
      const handleOnline = () => {
        console.log('Network reconnected, syncing...');
        performSync();
      };

      window.addEventListener('online', handleOnline);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
        window.removeEventListener('online', handleOnline);
      };
    } else {
      // Clear interval when signed out
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      hasSyncedRef.current = false;
    }
  }, [isSignedIn, isLoaded]);

  return {
    manualSync: performSync,
  };
}
