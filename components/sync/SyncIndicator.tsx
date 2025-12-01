"use client";

import { useStore } from '@/lib/store';
import { Cloud, CloudOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSync } from '@/hooks/useSync';
import { useUser } from '@clerk/nextjs';

export function SyncIndicator() {
  const { syncStatus } = useStore();
  const { manualSync } = useSync();
  const { isSignedIn } = useUser();

  if (!isSignedIn) {
    return null;
  }

  const getIcon = () => {
    if (syncStatus.isSyncing) {
      return <Loader2 className="h-4 w-4 animate-spin" />;
    }
    if (syncStatus.error) {
      return <CloudOff className="h-4 w-4 text-destructive" />;
    }
    return <Cloud className="h-4 w-4 text-muted-foreground" />;
  };

  const getTooltip = () => {
    if (syncStatus.isSyncing) {
      return 'Syncing...';
    }
    if (syncStatus.error) {
      return `Sync error: ${syncStatus.error}`;
    }
    if (syncStatus.lastSyncAt) {
      const lastSync = new Date(syncStatus.lastSyncAt);
      const now = new Date();
      const diffSeconds = Math.floor((now.getTime() - lastSync.getTime()) / 1000);

      if (diffSeconds < 60) {
        return 'Synced just now';
      } else if (diffSeconds < 3600) {
        const minutes = Math.floor(diffSeconds / 60);
        return `Synced ${minutes}m ago`;
      } else {
        const hours = Math.floor(diffSeconds / 3600);
        return `Synced ${hours}h ago`;
      }
    }
    return 'Click to sync';
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={manualSync}
      disabled={syncStatus.isSyncing}
      title={getTooltip()}
      className="relative"
    >
      {getIcon()}
      {syncStatus.error && (
        <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-destructive" />
      )}
    </Button>
  );
}
