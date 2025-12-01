"use client";

import { db } from "@/lib/db";

/**
 * Reset the local database and reinitialize with module structure
 */
export async function resetDatabase(): Promise<void> {
  try {
    console.log("Resetting database...");
    
    // Clear all existing nodes
    await db.nodes.clear();
    
    console.log("Database cleared successfully!");
    
    // Reload the page to trigger fresh initialization
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  } catch (error) {
    console.error("Failed to reset database:", error);
    throw error;
  }
}

