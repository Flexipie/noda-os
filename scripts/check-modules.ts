// Run this in browser console to check for duplicate modules
// Copy and paste into console on your app page

import { db } from '@/lib/db';

async function checkModules() {
  const allNodes = await db.nodes.toArray();

  const moduleFolders = allNodes.filter(node =>
    node.type === 'folder' &&
    node.parentId === null &&
    node.tags?.some(tag => tag.startsWith('module:'))
  );

  console.log('=== MODULE FOLDERS ===');
  console.log(`Found ${moduleFolders.length} module folders:\n`);

  const moduleGroups = new Map();

  moduleFolders.forEach(folder => {
    const moduleTag = folder.tags?.find(tag => tag.startsWith('module:'));
    const moduleId = moduleTag?.replace('module:', '');

    if (!moduleGroups.has(moduleId)) {
      moduleGroups.set(moduleId, []);
    }
    moduleGroups.get(moduleId).push(folder);
  });

  moduleGroups.forEach((folders, moduleId) => {
    console.log(`\n${moduleId}: ${folders.length} folder(s)`);
    folders.forEach((folder, index) => {
      console.log(`  ${index + 1}. "${folder.title}" (ID: ${folder.id})`);
      console.log(`     Created: ${new Date(folder.createdAt).toLocaleString()}`);
      console.log(`     Tags: ${folder.tags?.join(', ')}`);
    });
  });

  // Show duplicates
  const duplicates = Array.from(moduleGroups.entries()).filter(([_, folders]) => folders.length > 1);

  if (duplicates.length > 0) {
    console.log('\n=== DUPLICATES FOUND ===');
    duplicates.forEach(([moduleId, folders]) => {
      console.log(`\n${moduleId}: ${folders.length} duplicates`);
      // Suggest which to keep (newest one)
      const sorted = folders.sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      console.log(`  Keep: "${sorted[0].title}" (${sorted[0].id})`);
      console.log(`  Delete:`);
      sorted.slice(1).forEach(f => {
        console.log(`    - "${f.title}" (${f.id})`);
      });
    });
  }

  return { moduleFolders, duplicates };
}

// Run it
checkModules();
