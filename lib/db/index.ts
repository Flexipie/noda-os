import Dexie, { type EntityTable } from "dexie";
import type { Node, NodeLink, CreateLinkData } from "@/lib/types";
import type { Habit, HabitCompletion } from "@/lib/types/habits";
import type { UserStats, XPEvent, DailySnapshot } from "@/lib/types/gamification";
import type { Task } from "@/lib/types/tasks";

/**
 * Dexie database for Noda OS
 * Local-first storage with IndexedDB
 */
class NodaDB extends Dexie {
  nodes!: EntityTable<Node, "id">;
  links!: EntityTable<NodeLink, "id">;
  habits!: EntityTable<Habit, "id">;
  habitCompletions!: EntityTable<HabitCompletion, "id">;
  userStats!: EntityTable<UserStats, "id">;
  xpEvents!: EntityTable<XPEvent, "id">;
  dailySnapshots!: EntityTable<DailySnapshot, "id">;
  tasks!: EntityTable<Task, "id">;

  constructor() {
    super("NodaDB");

    this.version(2).stores({
      // Index fields: id (primary), parentId, type, tags, updatedAt, isPinned
      nodes:
        "id, parentId, type, *tags, updatedAt, isPinned, [parentId+orderIndex]",
      // Index fields: id (primary), sourceNodeId, targetNodeId, linkType
      links:
        "id, sourceNodeId, targetNodeId, linkType, [sourceNodeId+targetNodeId]",
    });

    // Version 3: Add habit tracking and gamification tables
    this.version(3).stores({
      nodes:
        "id, parentId, type, *tags, updatedAt, isPinned, [parentId+orderIndex]",
      links:
        "id, sourceNodeId, targetNodeId, linkType, [sourceNodeId+targetNodeId]",
      // Habits table indexes
      habits: "id, userId, isActive, *tags",
      // Habit completions indexes
      habitCompletions: "id, userId, habitId, completionDate, [habitId+completionDate], [userId+completionDate]",
      // User stats indexes
      userStats: "id, userId, currentLevel, totalXp",
      // XP events indexes
      xpEvents: "id, userId, eventType, category, createdAt, [userId+createdAt]",
      // Daily snapshots indexes
      dailySnapshots: "id, userId, snapshotDate, [userId+snapshotDate]",
    });

    // Version 4: Add tasks system
    this.version(4).stores({
      nodes:
        "id, parentId, type, *tags, updatedAt, isPinned, [parentId+orderIndex]",
      links:
        "id, sourceNodeId, targetNodeId, linkType, [sourceNodeId+targetNodeId]",
      habits: "id, userId, isActive, *tags",
      habitCompletions: "id, userId, habitId, completionDate, [habitId+completionDate], [userId+completionDate]",
      userStats: "id, userId, currentLevel, totalXp",
      xpEvents: "id, userId, eventType, category, createdAt, [userId+createdAt]",
      dailySnapshots: "id, userId, snapshotDate, [userId+snapshotDate]",
      // Tasks table indexes
      tasks: "id, userId, status, priority, dueDate, *tags, *linkedNodeIds, orderIndex, [userId+status], [userId+dueDate], [userId+priority]",
    });
  }
}

export const db = new NodaDB();

/**
 * CRUD Operations
 */

export async function createNode(node: Omit<Node, "id" | "createdAt" | "updatedAt">): Promise<Node> {
  const now = new Date().toISOString();
  const newNode: Node = {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    ...node,
  };

  await db.nodes.add(newNode);
  return newNode;
}

export async function getNode(id: string): Promise<Node | undefined> {
  return db.nodes.get(id);
}

export async function getNodesByParent(parentId: string | null): Promise<Node[]> {
  if (parentId === null) {
    return db.nodes.where("parentId").equals(null as any).toArray();
  }
  return db.nodes.where("parentId").equals(parentId).toArray();
}

export async function getAllNodes(): Promise<Node[]> {
  return db.nodes.toArray();
}

export async function getPinnedNodes(): Promise<Node[]> {
  return db.nodes.where("isPinned").equals(1 as any).toArray();
}

export async function updateNode(
  id: string,
  updates: Partial<Omit<Node, "id" | "createdAt">>
): Promise<void> {
  await db.nodes.update(id, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteNode(id: string): Promise<void> {
  // Recursively delete children
  const children = await getNodesByParent(id);
  await Promise.all(children.map((child) => deleteNode(child.id)));

  // Delete the node itself
  await db.nodes.delete(id);
}

export async function archiveNode(id: string): Promise<void> {
  await updateNode(id, { isArchived: true });
}

export async function moveNode(id: string, newParentId: string | null): Promise<void> {
  await updateNode(id, { parentId: newParentId });
}

export async function togglePin(id: string): Promise<void> {
  const node = await getNode(id);
  if (node) {
    await updateNode(id, { isPinned: !node.isPinned });
  }
}

export async function searchNodes(query: string): Promise<Node[]> {
  const lowerQuery = query.toLowerCase();
  return db.nodes
    .filter((node) => {
      // Search in title, tags, and content
      const titleMatch = node.title.toLowerCase().includes(lowerQuery);
      const tagsMatch = node.tags?.some((tag) =>
        tag.toLowerCase().includes(lowerQuery)
      ) || false;
      const contentMatch = node.content?.toLowerCase().includes(lowerQuery) || false;

      return titleMatch || tagsMatch || contentMatch;
    })
    .toArray();
}

export async function getArchivedNodes(): Promise<Node[]> {
  return db.nodes.where("isArchived").equals(1 as any).toArray();
}

/**
 * Batch operations for sync
 */
export async function batchUpdateNodes(nodes: Node[]): Promise<void> {
  await db.nodes.bulkPut(nodes);
}

export async function clearAllNodes(): Promise<void> {
  await db.nodes.clear();
}

/**
 * Link CRUD Operations
 */

export async function createLink(linkData: CreateLinkData): Promise<NodeLink> {
  const now = new Date().toISOString();
  const newLink: NodeLink = {
    id: crypto.randomUUID(),
    userId: 'local', // Will be updated by sync layer
    linkType: linkData.linkType || 'reference',
    createdAt: now,
    updatedAt: now,
    ...linkData,
  };

  await db.links.add(newLink);
  return newLink;
}

export async function getLink(id: string): Promise<NodeLink | undefined> {
  return db.links.get(id);
}

export async function getAllLinks(): Promise<NodeLink[]> {
  return db.links.orderBy('createdAt').toArray();
}

export async function getLinksFromNode(nodeId: string): Promise<NodeLink[]> {
  return db.links.where('sourceNodeId').equals(nodeId).toArray();
}

export async function getLinksToNode(nodeId: string): Promise<NodeLink[]> {
  return db.links.where('targetNodeId').equals(nodeId).toArray();
}

export async function getLinksBetweenNodes(sourceNodeId: string, targetNodeId: string): Promise<NodeLink[]> {
  return db.links
    .where('[sourceNodeId+targetNodeId]')
    .equals([sourceNodeId, targetNodeId])
    .toArray();
}

export async function updateLink(id: string, updates: Partial<NodeLink>): Promise<void> {
  const now = new Date().toISOString();
  await db.links.update(id, { ...updates, updatedAt: now });
}

export async function deleteLink(id: string): Promise<void> {
  await db.links.delete(id);
}

export async function deleteLinksForNode(nodeId: string): Promise<void> {
  // Delete all links where this node is either source or target
  const linksToDelete = await db.links
    .where('sourceNodeId').equals(nodeId)
    .or('targetNodeId').equals(nodeId)
    .toArray();
    
  const linkIds = linksToDelete.map(link => link.id);
  await db.links.bulkDelete(linkIds);
}

/**
 * Batch operations for links sync
 */
export async function batchUpdateLinks(links: NodeLink[]): Promise<void> {
  await db.links.bulkPut(links);
}

export async function clearAllLinks(): Promise<void> {
  await db.links.clear();
}

/**
 * Tag-based query operations
 */

// Get all nodes with a specific tag
export async function getNodesByTag(tag: string): Promise<Node[]> {
  return db.nodes
    .where('tags')
    .equals(tag)
    .toArray();
}

// Get all unique tags across all nodes
export async function getAllTags(): Promise<string[]> {
  const allNodes = await db.nodes.toArray();
  const tagSet = new Set<string>();

  allNodes.forEach(node => {
    if (node.tags) {
      node.tags.forEach(tag => tagSet.add(tag));
    }
  });

  return Array.from(tagSet).sort();
}

// Get tag usage statistics
export async function getTagStats(): Promise<Array<{ tag: string; count: number }>> {
  const allNodes = await db.nodes.toArray();
  const tagCounts = new Map<string, number>();

  allNodes.forEach(node => {
    if (node.tags) {
      node.tags.forEach(tag => {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      });
    }
  });

  return Array.from(tagCounts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count); // Sort by count descending
}

// Get nodes with multiple tags (intersection or union)
export async function getNodesByTags(
  tags: string[],
  matchAll: boolean = false
): Promise<Node[]> {
  const allNodes = await db.nodes.toArray();

  return allNodes.filter(node => {
    if (!node.tags || node.tags.length === 0) return false;

    if (matchAll) {
      // Node must have ALL specified tags
      return tags.every(tag => node.tags!.includes(tag));
    } else {
      // Node must have ANY of the specified tags
      return tags.some(tag => node.tags!.includes(tag));
    }
  });
}

// Get related nodes based on shared tags
export async function getRelatedNodesByTags(
  nodeId: string,
  minSharedTags: number = 1
): Promise<Array<{ node: Node; sharedTags: string[]; sharedCount: number }>> {
  const targetNode = await db.nodes.get(nodeId);
  if (!targetNode || !targetNode.tags || targetNode.tags.length === 0) {
    return [];
  }

  const allNodes = await db.nodes.toArray();
  const related: Array<{ node: Node; sharedTags: string[]; sharedCount: number }> = [];

  allNodes.forEach(node => {
    // Skip the target node itself
    if (node.id === nodeId) return;

    // Skip nodes without tags
    if (!node.tags || node.tags.length === 0) return;

    // Find shared tags
    const sharedTags = targetNode.tags!.filter(tag => node.tags!.includes(tag));

    // Only include if meets minimum shared tags threshold
    if (sharedTags.length >= minSharedTags) {
      related.push({
        node,
        sharedTags,
        sharedCount: sharedTags.length
      });
    }
  });

  // Sort by number of shared tags (descending)
  return related.sort((a, b) => b.sharedCount - a.sharedCount);
}

/**
 * Habit CRUD Operations
 */

export async function createHabit(habit: Omit<Habit, "id" | "createdAt" | "updatedAt">): Promise<Habit> {
  const now = new Date();
  const newHabit: Habit = {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    ...habit,
  };

  await db.habits.add(newHabit);
  return newHabit;
}

export async function getHabit(id: string): Promise<Habit | undefined> {
  return db.habits.get(id);
}

export async function getAllHabits(userId: string): Promise<Habit[]> {
  return db.habits.where("userId").equals(userId).toArray();
}

export async function getActiveHabits(userId: string): Promise<Habit[]> {
  return db.habits
    .where("userId")
    .equals(userId)
    .and((habit) => habit.isActive === true)
    .toArray();
}

export async function updateHabit(
  id: string,
  updates: Partial<Omit<Habit, "id" | "createdAt">>
): Promise<void> {
  await db.habits.update(id, {
    ...updates,
    updatedAt: new Date(),
  });
}

export async function deleteHabit(id: string): Promise<void> {
  await db.habits.delete(id);
  // Delete all completions for this habit
  await db.habitCompletions.where("habitId").equals(id).delete();
}

export async function batchUpdateHabits(habits: Habit[]): Promise<void> {
  await db.habits.bulkPut(habits);
}

/**
 * Habit Completion CRUD Operations
 */

export async function createHabitCompletion(
  completion: Omit<HabitCompletion, "id" | "createdAt">
): Promise<HabitCompletion> {
  const now = new Date();
  const newCompletion: HabitCompletion = {
    id: crypto.randomUUID(),
    createdAt: now,
    ...completion,
  };

  await db.habitCompletions.add(newCompletion);
  return newCompletion;
}

export async function getHabitCompletion(id: string): Promise<HabitCompletion | undefined> {
  return db.habitCompletions.get(id);
}

export async function getHabitCompletions(habitId: string): Promise<HabitCompletion[]> {
  return db.habitCompletions
    .where("habitId")
    .equals(habitId)
    .reverse()
    .sortBy("completionDate");
}

export async function getHabitCompletionsByDate(
  userId: string,
  date: Date
): Promise<HabitCompletion[]> {
  const dateStr = date.toISOString().split("T")[0];
  return db.habitCompletions
    .where("[userId+completionDate]")
    .equals([userId, new Date(dateStr)])
    .toArray();
}

export async function deleteHabitCompletion(id: string): Promise<void> {
  await db.habitCompletions.delete(id);
}

export async function batchUpdateHabitCompletions(completions: HabitCompletion[]): Promise<void> {
  await db.habitCompletions.bulkPut(completions);
}

/**
 * User Stats CRUD Operations
 */

export async function createUserStats(stats: Omit<UserStats, "id" | "createdAt" | "updatedAt">): Promise<UserStats> {
  const now = new Date();
  const newStats: UserStats = {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    ...stats,
  };

  await db.userStats.add(newStats);
  return newStats;
}

export async function getUserStats(userId: string): Promise<UserStats | undefined> {
  return db.userStats.where("userId").equals(userId).first();
}

export async function updateUserStats(
  userId: string,
  updates: Partial<Omit<UserStats, "id" | "userId" | "createdAt">>
): Promise<void> {
  const stats = await getUserStats(userId);
  if (stats) {
    await db.userStats.update(stats.id, {
      ...updates,
      updatedAt: new Date(),
    });
  }
}

export async function batchUpdateUserStats(stats: UserStats[]): Promise<void> {
  await db.userStats.bulkPut(stats);
}

/**
 * XP Event CRUD Operations
 */

export async function createXPEvent(event: Omit<XPEvent, "id" | "createdAt">): Promise<XPEvent> {
  const now = new Date();
  const newEvent: XPEvent = {
    id: crypto.randomUUID(),
    createdAt: now,
    ...event,
  };

  await db.xpEvents.add(newEvent);
  return newEvent;
}

export async function getXPEvents(userId: string, limit?: number): Promise<XPEvent[]> {
  const query = db.xpEvents.where("[userId+createdAt]").between([userId, new Date(0)], [userId, new Date()]).reverse();

  if (limit) {
    return query.limit(limit).toArray();
  }

  return query.toArray();
}

export async function getXPEventsByCategory(userId: string, category: string): Promise<XPEvent[]> {
  return db.xpEvents
    .where("userId")
    .equals(userId)
    .and((event) => event.category === category)
    .reverse()
    .sortBy("createdAt");
}

export async function batchUpdateXPEvents(events: XPEvent[]): Promise<void> {
  await db.xpEvents.bulkPut(events);
}

/**
 * Daily Snapshot CRUD Operations
 */

export async function createDailySnapshot(
  snapshot: Omit<DailySnapshot, "id" | "createdAt">
): Promise<DailySnapshot> {
  const now = new Date();
  const newSnapshot: DailySnapshot = {
    id: crypto.randomUUID(),
    createdAt: now,
    ...snapshot,
  };

  await db.dailySnapshots.add(newSnapshot);
  return newSnapshot;
}

export async function getDailySnapshot(
  userId: string,
  date: Date
): Promise<DailySnapshot | undefined> {
  const dateStr = date.toISOString().split("T")[0];
  return db.dailySnapshots
    .where("[userId+snapshotDate]")
    .equals([userId, new Date(dateStr)])
    .first();
}

export async function getDailySnapshots(
  userId: string,
  startDate: Date,
  endDate: Date
): Promise<DailySnapshot[]> {
  return db.dailySnapshots
    .where("[userId+snapshotDate]")
    .between([userId, startDate], [userId, endDate])
    .sortBy("snapshotDate");
}

export async function updateDailySnapshot(
  id: string,
  updates: Partial<Omit<DailySnapshot, "id" | "createdAt">>
): Promise<void> {
  await db.dailySnapshots.update(id, updates);
}

export async function batchUpdateDailySnapshots(snapshots: DailySnapshot[]): Promise<void> {
  await db.dailySnapshots.bulkPut(snapshots);
}

/**
 * Task CRUD Operations
 */

export async function createTask(task: Omit<Task, "id" | "createdAt" | "updatedAt">): Promise<Task> {
  const now = new Date();
  const newTask: Task = {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    ...task,
  };

  await db.tasks.add(newTask);
  return newTask;
}

export async function getTask(id: string): Promise<Task | undefined> {
  return db.tasks.get(id);
}

export async function getAllTasks(userId: string): Promise<Task[]> {
  return db.tasks.where("userId").equals(userId).toArray();
}

export async function getTasksByStatus(userId: string, status: Task["status"]): Promise<Task[]> {
  return db.tasks.where("[userId+status]").equals([userId, status]).toArray();
}

export async function getTasksByPriority(userId: string, priority: Task["priority"]): Promise<Task[]> {
  return db.tasks.where("[userId+priority]").equals([userId, priority]).toArray();
}

export async function getTasksDueBy(userId: string, dueDate: Date): Promise<Task[]> {
  return db.tasks
    .where("[userId+dueDate]")
    .between([userId, new Date(0)], [userId, dueDate])
    .toArray();
}

export async function getOverdueTasks(userId: string): Promise<Task[]> {
  const now = new Date();
  return db.tasks
    .where("userId")
    .equals(userId)
    .and((task) => task.dueDate != null && task.dueDate < now && task.status !== 'done')
    .toArray();
}

export async function getTasksByTag(userId: string, tag: string): Promise<Task[]> {
  return db.tasks
    .where("userId")
    .equals(userId)
    .and((task) => task.tags.includes(tag))
    .toArray();
}

export async function getSubtasks(parentTaskId: string): Promise<Task[]> {
  return db.tasks
    .where("parentTaskId")
    .equals(parentTaskId)
    .sortBy("orderIndex");
}

export async function getLinkedTasks(nodeId: string): Promise<Task[]> {
  return db.tasks
    .filter((task) => task.linkedNodeIds.includes(nodeId))
    .toArray();
}

export async function updateTask(
  id: string,
  updates: Partial<Omit<Task, "id" | "createdAt">>
): Promise<void> {
  await db.tasks.update(id, {
    ...updates,
    updatedAt: new Date(),
  });
}

export async function deleteTask(id: string): Promise<void> {
  // Delete all subtasks
  const subtasks = await getSubtasks(id);
  await Promise.all(subtasks.map((subtask) => deleteTask(subtask.id)));

  // Delete the task itself
  await db.tasks.delete(id);
}

export async function archiveTask(id: string): Promise<void> {
  await updateTask(id, { isArchived: true });
}

export async function toggleTaskStatus(id: string): Promise<void> {
  const task = await getTask(id);
  if (task) {
    const newStatus = task.status === 'done' ? 'todo' : 'done';
    const completedAt = newStatus === 'done' ? new Date() : null;
    await updateTask(id, { status: newStatus, completedAt });
  }
}

export async function batchUpdateTasks(tasks: Task[]): Promise<void> {
  await db.tasks.bulkPut(tasks);
}

export async function clearAllTasks(): Promise<void> {
  await db.tasks.clear();
}
