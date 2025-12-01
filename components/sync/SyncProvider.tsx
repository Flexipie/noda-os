"use client";

import { useSync } from '@/hooks/useSync';

/**
 * Provider component that initializes the sync system
 * Add this to your root layout
 */
export function SyncProvider({ children }: { children: React.ReactNode }) {
  useSync();
  return <>{children}</>;
}
