import { db } from "./db";

/**
 * Finds and removes duplicate module folders
 * Keeps the newest version of each module
 */
export async function cleanupDuplicateModules() {
  console.log("🔍 Checking for duplicate modules...");

  const allNodes = await db.nodes.toArray();

  const moduleFolders = allNodes.filter(
    (node) =>
      node.type === "folder" &&
      node.parentId === null &&
      node.tags?.some((tag) => tag.startsWith("module:"))
  );

  console.log(`Found ${moduleFolders.length} module folders`);

  // Group by module ID
  const moduleGroups = new Map<string, typeof moduleFolders>();

  moduleFolders.forEach((folder) => {
    const moduleTag = folder.tags?.find((tag) => tag.startsWith("module:"));
    const moduleId = moduleTag?.replace("module:", "") || "";

    if (!moduleGroups.has(moduleId)) {
      moduleGroups.set(moduleId, []);
    }
    moduleGroups.get(moduleId)!.push(folder);
  });

  // Find duplicates
  const duplicates = Array.from(moduleGroups.entries()).filter(
    ([_, folders]) => folders.length > 1
  );

  if (duplicates.length === 0) {
    console.log("✅ No duplicates found!");
    return { deleted: 0, kept: moduleFolders.length };
  }

  console.log(`\n⚠️  Found ${duplicates.length} duplicate module(s):\n`);

  let deletedCount = 0;

  for (const [moduleId, folders] of duplicates) {
    // Sort by creation date (newest first)
    const sorted = folders.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const toKeep = sorted[0];
    const toDelete = sorted.slice(1);

    console.log(`📁 ${moduleId}:`);
    console.log(`   ✅ Keeping: "${toKeep.title}" (${toKeep.id})`);
    console.log(`   ❌ Deleting ${toDelete.length}:`);

    for (const folder of toDelete) {
      console.log(`      - "${folder.title}" (${folder.id})`);

      // Delete the folder and all its children
      await deleteNodeAndChildren(folder.id);
      deletedCount++;
    }
  }

  console.log(`\n✅ Cleanup complete!`);
  console.log(`   Deleted: ${deletedCount} duplicate(s)`);
  console.log(`   Kept: ${moduleGroups.size} module(s)`);

  return { deleted: deletedCount, kept: moduleGroups.size };
}

async function deleteNodeAndChildren(nodeId: string): Promise<void> {
  // Get all children
  const children = await db.nodes.where("parentId").equals(nodeId).toArray();

  // Recursively delete children
  for (const child of children) {
    await deleteNodeAndChildren(child.id);
  }

  // Delete the node itself
  await db.nodes.delete(nodeId);
}

// Export to window for console access
if (typeof window !== "undefined") {
  (window as any).cleanupDuplicateModules = cleanupDuplicateModules;
}
