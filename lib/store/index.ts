import { create } from "zustand";
import type { Node, FolderPrefs, PomodoroState, PomodoroSettings, NodeLink, CreateLinkData, BacklinkInfo } from "@/lib/types";
import type { SyncStatus } from "@/lib/sync/types";
import type { Habit, HabitWithProgress, CreateHabitInput, UpdateHabitInput } from "@/lib/types/habits";
import type { UserStats, CategoryStats, MomentumData, XPReward } from "@/lib/types/gamification";
import type { Task, CreateTaskInput, UpdateTaskInput, TaskView, TaskStatus, TaskPriority } from "@/lib/types/tasks";
import * as db from "@/lib/db";
import { HabitService } from "@/lib/services/HabitService";
import { XPService } from "@/lib/services/XPService";
import { TaskService } from "@/lib/services/TaskService";
import { ModuleService, CORE_MODULES } from "@/lib/modules/service";

/**
 * Nodes slice - manages the node data and operations
 */
interface NodesState {
  nodes: Node[];
  loading: boolean;
  currentNodeId: string | null;
  currentParentId: string | null;

  // Actions
  loadNodes: () => Promise<void>;
  loadNodesByParent: (parentId: string | null) => Promise<void>;
  addNode: (node: Omit<Node, "id" | "createdAt" | "updatedAt">) => Promise<Node>;
  updateNode: (id: string, updates: Partial<Node>) => Promise<void>;
  deleteNode: (id: string) => Promise<void>;
  archiveNode: (id: string) => Promise<void>;
  moveNode: (id: string, newParentId: string | null) => Promise<void>;
  togglePin: (id: string) => Promise<void>;
  setCurrentNode: (id: string | null) => void;
  setCurrentParent: (parentId: string | null) => void;
  getNode: (id: string) => Node | undefined;
  getChildren: (parentId: string | null) => Node[];
  getPinnedNodes: () => Node[];
}

/**
 * UI slice - manages UI state
 */
interface UIState {
  sidebarOpen: boolean;
  commandPaletteOpen: boolean;
  quickCaptureOpen: boolean;
  aiChatOpen: boolean;
  zenMode: boolean;
  voiceRecordingActive: boolean;
  folderPrefs: Record<string, FolderPrefs>; // keyed by folderId
  expandedFolders: Set<string>; // Set of expanded folder IDs
  moduleFolders: Array<{ id: string; name: string; folder: Node }>; // Cached module folders

  // Actions
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleCommandPalette: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  toggleQuickCapture: () => void;
  setQuickCaptureOpen: (open: boolean) => void;
  toggleAIChat: () => void;
  setAIChatOpen: (open: boolean) => void;
  toggleZenMode: () => void;
  setZenMode: (enabled: boolean) => void;
  startVoiceRecording: () => void;
  stopVoiceRecording: () => void;
  setFolderPrefs: (folderId: string, prefs: FolderPrefs) => void;
  getFolderPrefs: (folderId: string) => FolderPrefs;
  toggleFolderExpansion: (folderId: string) => void;
  isFolderExpanded: (folderId: string) => boolean;
  loadModuleFolders: () => Promise<void>;
}

/**
 * Sync slice - manages sync state
 */
interface SyncState {
  syncStatus: SyncStatus;

  // Actions
  setSyncStatus: (status: SyncStatus) => void;
  startSync: () => void;
  finishSync: (error?: string | null) => void;
}

/**
 * Pomodoro slice - manages pomodoro timer
 */
interface PomodoroSlice {
  pomodoroState: PomodoroState;
  pomodoroSettings: PomodoroSettings;

  // Actions
  startPomodoro: () => void;
  pausePomodoro: () => void;
  resumePomodoro: () => void;
  resetPomodoro: () => void;
  skipPomodoro: () => void;
  tickPomodoro: () => void;
  completePomodoro: () => void;
  updatePomodoroSettings: (settings: Partial<PomodoroSettings>) => void;
}

/**
 * Selection slice - manages current selection
 */
interface SelectionState {
  selectedNodeIds: string[];

  // Actions
  selectNode: (id: string) => void;
  deselectNode: (id: string) => void;
  toggleNodeSelection: (id: string) => void;
  clearSelection: () => void;
  setSelection: (ids: string[]) => void;
}

/**
 * Links slice - manages node relationships and connections
 */
interface LinksState {
  links: NodeLink[];
  loadingLinks: boolean;

  // Actions
  loadLinks: () => Promise<void>;
  loadLinksForNode: (nodeId: string) => Promise<void>;
  createLink: (linkData: CreateLinkData) => Promise<NodeLink>;
  deleteLink: (linkId: string) => Promise<void>;
  getLinksFromNode: (nodeId: string) => NodeLink[];
  getLinksToNode: (nodeId: string) => NodeLink[];
  getBacklinks: (nodeId: string) => BacklinkInfo[];
  getRelatedNodes: (nodeId: string) => Node[];
}

/**
 * Tags slice - manages tag-based connectivity and discovery
 */
interface TagsState {
  allTags: string[];
  tagStats: Map<string, number>;
  loadingTags: boolean;

  // Actions
  loadTags: () => Promise<void>;
  getNodesByTag: (tag: string) => Promise<Node[]>;
  getRelatedNodesByTags: (nodeId: string, minSharedTags?: number) => Promise<Array<{ node: Node; sharedTags: string[]; sharedCount: number }>>;
  getTagStats: () => Promise<Array<{ tag: string; count: number }>>;
  getMostUsedTags: (limit: number) => string[];
  searchTags: (query: string) => string[];
}

/**
 * Habits slice - manages habit tracking
 */
interface HabitsState {
  habits: HabitWithProgress[];
  loadingHabits: boolean;
  userId: string | null;

  // Actions
  setUserId: (userId: string) => void;
  loadHabits: () => Promise<void>;
  createHabit: (input: CreateHabitInput) => Promise<Habit>;
  updateHabit: (id: string, updates: UpdateHabitInput) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  completeHabit: (habitId: string, notes?: string) => Promise<void>;
  uncompleteHabit: (habitId: string) => Promise<void>;
  getHabitsDueToday: () => HabitWithProgress[];
}

/**
 * Gamification slice - manages XP, levels, and streaks
 */
interface GamificationState {
  userStats: UserStats | null;
  categoryStats: CategoryStats[];
  momentumData: MomentumData[];
  loadingGamification: boolean;

  // Actions
  loadGamification: () => Promise<void>;
  awardHabitXP: (habitId: string, category?: string) => Promise<XPReward>;
  awardTaskXP: (taskId: string, category?: string) => Promise<XPReward>;
  awardPomodoroXP: (pomodoroId: string, category?: string) => Promise<XPReward>;
  updateStreak: (currentStreak: number) => Promise<void>;
  getLevelProgress: () => Promise<{
    currentLevel: number;
    currentXp: number;
    levelTitle: string;
    progress: {
      current: number;
      required: number;
      percentage: number;
    };
  }>;
  refreshMomentumData: (days?: number) => Promise<void>;
}

/**
 * Tasks slice - manages task system
 */
interface TasksState {
  tasks: Task[];
  loadingTasks: boolean;
  tasksModalOpen: boolean;
  userId: string | null;

  // Actions
  setUserId: (userId: string | null) => void;
  loadTasks: () => Promise<void>;
  createTask: (input: CreateTaskInput) => Promise<Task>;
  updateTask: (id: string, updates: UpdateTaskInput) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTaskStatus: (id: string) => Promise<void>;
  updateTaskStatus: (id: string, status: TaskStatus) => Promise<void>;
  updateTaskPriority: (id: string, priority: TaskPriority) => Promise<void>;

  // Views
  getTaskViews: () => Promise<TaskView>;
  getTasksForToday: () => Task[];
  getTasksForWeek: () => Promise<Task[]>;
  getOverdueTasks: () => Task[];

  // Subtasks
  addSubtask: (parentId: string, title: string) => Promise<Task>;
  getSubtasks: (parentId: string) => Promise<Task[]>;

  // Context
  linkTaskToNode: (taskId: string, nodeId: string) => Promise<void>;
  unlinkTaskFromNode: (taskId: string, nodeId: string) => Promise<void>;
  getLinkedTasks: (nodeId: string) => Task[];

  // UI
  toggleTasksModal: () => void;
  setTasksModalOpen: (open: boolean) => void;
}

/**
 * Combined store type
 */
type Store = NodesState & UIState & SyncState & SelectionState & PomodoroSlice & LinksState & TagsState & HabitsState & GamificationState & TasksState;

export const useStore = create<Store>((set, get) => ({
  // Nodes state
  nodes: [],
  loading: false,
  currentNodeId: null,
  currentParentId: null,

  loadNodes: async () => {
    set({ loading: true });
    try {
      const nodes = await db.getAllNodes();
      set({ nodes, loading: false });
    } catch (error) {
      console.error("Failed to load nodes:", error);
      set({ loading: false });
    }
  },

  loadNodesByParent: async (parentId: string | null) => {
    set({ loading: true, currentParentId: parentId });
    try {
      const nodes = await db.getNodesByParent(parentId);
      const existingNodes = get().nodes;
      // Merge with existing nodes to keep the cache
      const mergedNodes = [
        ...existingNodes.filter((n) => n.parentId !== parentId),
        ...nodes,
      ];
      set({ nodes: mergedNodes, loading: false });
    } catch (error) {
      console.error("Failed to load nodes by parent:", error);
      set({ loading: false });
    }
  },

  addNode: async (nodeData) => {
    const newNode = await db.createNode(nodeData);
    set((state) => ({ nodes: [...state.nodes, newNode] }));
    return newNode;
  },

  updateNode: async (id, updates) => {
    await db.updateNode(id, updates);
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n
      ),
    }));
  },

  deleteNode: async (id) => {
    await db.deleteNode(id);

    // Helper function to get all descendants
    const getAllDescendants = (nodeId: string, nodes: Node[]): string[] => {
      const descendants: string[] = [];
      const children = nodes.filter(n => n.parentId === nodeId);

      children.forEach(child => {
        descendants.push(child.id);
        descendants.push(...getAllDescendants(child.id, nodes));
      });

      return descendants;
    };

    set((state) => {
      const idsToRemove = new Set([id, ...getAllDescendants(id, state.nodes)]);
      return {
        nodes: state.nodes.filter((n) => !idsToRemove.has(n.id)),
      };
    });
  },

  archiveNode: async (id) => {
    await db.archiveNode(id);
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === id ? { ...n, isArchived: true, updatedAt: new Date().toISOString() } : n
      ),
    }));
  },

  moveNode: async (id, newParentId) => {
    await db.moveNode(id, newParentId);
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === id ? { ...n, parentId: newParentId, updatedAt: new Date().toISOString() } : n
      ),
    }));
  },

  togglePin: async (id) => {
    await db.togglePin(id);
    const node = get().nodes.find((n) => n.id === id);
    if (node) {
      set((state) => ({
        nodes: state.nodes.map((n) =>
          n.id === id ? { ...n, isPinned: !node.isPinned, updatedAt: new Date().toISOString() } : n
        ),
      }));
    }
  },

  setCurrentNode: (id) => set({ currentNodeId: id }),
  setCurrentParent: (parentId) => set({ currentParentId: parentId }),

  getNode: (id) => get().nodes.find((n) => n.id === id),

  getChildren: (parentId) => {
    const nodes = get().nodes.filter((n) => n.parentId === parentId && !n.isArchived);
    const prefs = get().getFolderPrefs(parentId || 'root');

    // Apply sorting based on folder preferences
    const sorted = [...nodes].sort((a, b) => {
      switch (prefs.sort) {
        case 'title':
          return a.title.localeCompare(b.title);
        case 'manual':
          return (a.orderIndex ?? 999) - (b.orderIndex ?? 999);
        case 'updatedAt':
        default:
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
    });

    // Apply type filter if set
    if (prefs.filter?.type) {
      return sorted.filter((n) => n.type === prefs.filter?.type);
    }

    // Apply tag filter if set
    if (prefs.filter?.tags && prefs.filter.tags.length > 0) {
      return sorted.filter((n) =>
        prefs.filter?.tags?.some((tag) => n.tags?.includes(tag))
      );
    }

    return sorted;
  },

  getPinnedNodes: () => get().nodes.filter((n) => n.isPinned && !n.isArchived),

  // UI state
  sidebarOpen: true,
  commandPaletteOpen: false,
  quickCaptureOpen: false,
  aiChatOpen: false,
  zenMode: false,
  voiceRecordingActive: false,
  folderPrefs: {},
  expandedFolders: new Set<string>(),
  moduleFolders: [],

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleCommandPalette: () =>
    set((state) => ({ commandPaletteOpen: !state.commandPaletteOpen })),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  toggleQuickCapture: () =>
    set((state) => ({ quickCaptureOpen: !state.quickCaptureOpen })),
  setQuickCaptureOpen: (open) => set({ quickCaptureOpen: open }),
  toggleAIChat: () =>
    set((state) => ({ aiChatOpen: !state.aiChatOpen })),
  setAIChatOpen: (open) => set({ aiChatOpen: open }),
  toggleZenMode: () => set((state) => ({ zenMode: !state.zenMode })),
  setZenMode: (enabled) => set({ zenMode: enabled }),
  startVoiceRecording: () => set({ voiceRecordingActive: true }),
  stopVoiceRecording: () => set({ voiceRecordingActive: false }),

  setFolderPrefs: (folderId, prefs) =>
    set((state) => ({
      folderPrefs: { ...state.folderPrefs, [folderId]: prefs },
    })),

  getFolderPrefs: (folderId) =>
    get().folderPrefs[folderId] || { sort: "updatedAt" },

  toggleFolderExpansion: (folderId) =>
    set((state) => {
      const newExpanded = new Set(state.expandedFolders);
      if (newExpanded.has(folderId)) {
        newExpanded.delete(folderId);
      } else {
        newExpanded.add(folderId);
      }
      return { expandedFolders: newExpanded };
    }),

  isFolderExpanded: (folderId) => get().expandedFolders.has(folderId),

  loadModuleFolders: async () => {
    const nodes = get().nodes;
    const allRootFolders = nodes.filter(n => n.type === "folder" && n.parentId === null);
    const modules: Array<{ id: string; name: string; folder: Node }> = [];

    // Load core modules
    for (const module of CORE_MODULES.filter(m => m.autoCreate)) {
      const folder = await ModuleService.getModuleFolder(module.id);
      if (folder) {
        modules.push({ id: module.id, name: module.name, folder });
      }
    }

    // Load custom modules
    const customModules = allRootFolders.filter(folder =>
      folder.tags?.some(tag => tag.startsWith("module:")) &&
      !modules.some(m => m.folder.id === folder.id)
    );

    customModules.forEach(folder => {
      const moduleTag = folder.tags?.find(tag => tag.startsWith("module:"));
      if (moduleTag) {
        modules.push({
          id: moduleTag.replace("module:", ""),
          name: folder.title,
          folder
        });
      }
    });

    set({ moduleFolders: modules });
  },

  // Sync state
  syncStatus: {
    isSyncing: false,
    lastSyncAt: null,
    error: null,
  },

  setSyncStatus: (status) => set({ syncStatus: status }),

  startSync: () =>
    set({
      syncStatus: {
        isSyncing: true,
        lastSyncAt: get().syncStatus.lastSyncAt,
        error: null,
      },
    }),

  finishSync: (error = null) =>
    set({
      syncStatus: {
        isSyncing: false,
        lastSyncAt: error ? get().syncStatus.lastSyncAt : new Date().toISOString(),
        error,
      },
    }),

  // Selection state
  selectedNodeIds: [],

  selectNode: (id) =>
    set((state) => ({
      selectedNodeIds: [...state.selectedNodeIds, id],
    })),

  deselectNode: (id) =>
    set((state) => ({
      selectedNodeIds: state.selectedNodeIds.filter((nid) => nid !== id),
    })),

  toggleNodeSelection: (id) =>
    set((state) => ({
      selectedNodeIds: state.selectedNodeIds.includes(id)
        ? state.selectedNodeIds.filter((nid) => nid !== id)
        : [...state.selectedNodeIds, id],
    })),

  clearSelection: () => set({ selectedNodeIds: [] }),
  setSelection: (ids) => set({ selectedNodeIds: ids }),

  // Pomodoro state
  pomodoroState: {
    mode: "idle",
    timeRemaining: 0,
    isRunning: false,
    completedPomodoros: 0,
  },

  pomodoroSettings: {
    workDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    pomodorosUntilLongBreak: 4,
    autoStartBreaks: false,
    autoStartWork: false,
    soundEnabled: true,
  },

  startPomodoro: () => {
    const settings = get().pomodoroSettings;
    set({
      pomodoroState: {
        mode: "work",
        timeRemaining: settings.workDuration * 60,
        isRunning: true,
        completedPomodoros: get().pomodoroState.completedPomodoros,
      },
    });
  },

  pausePomodoro: () =>
    set((state) => ({
      pomodoroState: {
        ...state.pomodoroState,
        isRunning: false,
      },
    })),

  resumePomodoro: () =>
    set((state) => ({
      pomodoroState: {
        ...state.pomodoroState,
        isRunning: true,
      },
    })),

  resetPomodoro: () =>
    set({
      pomodoroState: {
        mode: "idle",
        timeRemaining: 0,
        isRunning: false,
        completedPomodoros: 0,
      },
    }),

  skipPomodoro: () => {
    const state = get().pomodoroState;
    const settings = get().pomodoroSettings;

    if (state.mode === "work") {
      // Skip to break
      const isLongBreak = (state.completedPomodoros + 1) % settings.pomodorosUntilLongBreak === 0;
      const breakMode = isLongBreak ? "longBreak" : "shortBreak";
      const breakDuration = isLongBreak ? settings.longBreakDuration : settings.shortBreakDuration;

      set({
        pomodoroState: {
          mode: breakMode,
          timeRemaining: breakDuration * 60,
          isRunning: settings.autoStartBreaks,
          completedPomodoros: state.completedPomodoros + 1,
        },
      });
    } else {
      // Skip to work
      set({
        pomodoroState: {
          mode: "work",
          timeRemaining: settings.workDuration * 60,
          isRunning: settings.autoStartWork,
          completedPomodoros: state.completedPomodoros,
        },
      });
    }
  },

  tickPomodoro: () => {
    const state = get().pomodoroState;
    if (!state.isRunning) return;

    if (state.timeRemaining <= 1) {
      get().completePomodoro();
    } else {
      set({
        pomodoroState: {
          ...state,
          timeRemaining: state.timeRemaining - 1,
        },
      });
    }
  },

  completePomodoro: () => {
    const state = get().pomodoroState;
    const settings = get().pomodoroSettings;

    if (state.mode === "work") {
      // Work completed - move to break
      const isLongBreak = (state.completedPomodoros + 1) % settings.pomodorosUntilLongBreak === 0;
      const breakMode = isLongBreak ? "longBreak" : "shortBreak";
      const breakDuration = isLongBreak ? settings.longBreakDuration : settings.shortBreakDuration;

      set({
        pomodoroState: {
          mode: breakMode,
          timeRemaining: breakDuration * 60,
          isRunning: settings.autoStartBreaks,
          completedPomodoros: state.completedPomodoros + 1,
        },
      });
    } else {
      // Break completed - move to work
      set({
        pomodoroState: {
          mode: "work",
          timeRemaining: settings.workDuration * 60,
          isRunning: settings.autoStartWork,
          completedPomodoros: state.completedPomodoros,
        },
      });
    }
  },

  updatePomodoroSettings: (newSettings) =>
    set((state) => ({
      pomodoroSettings: {
        ...state.pomodoroSettings,
        ...newSettings,
      },
    })),

  // Links state
  links: [],
  loadingLinks: false,

  loadLinks: async () => {
    set({ loadingLinks: true });
    try {
      const links = await db.getAllLinks();
      set({ links, loadingLinks: false });
    } catch (error) {
      console.error("Failed to load links:", error);
      set({ loadingLinks: false });
    }
  },

  loadLinksForNode: async (nodeId: string) => {
    set({ loadingLinks: true });
    try {
      const linksFromNode = await db.getLinksFromNode(nodeId);
      const linksToNode = await db.getLinksToNode(nodeId);
      const allNodeLinks = [...linksFromNode, ...linksToNode];
      
      // Merge with existing links, avoiding duplicates
      const existingLinks = get().links;
      const mergedLinks = [...existingLinks];
      
      allNodeLinks.forEach(link => {
        const exists = mergedLinks.some(existing => existing.id === link.id);
        if (!exists) {
          mergedLinks.push(link);
        }
      });
      
      set({ links: mergedLinks, loadingLinks: false });
    } catch (error) {
      console.error("Failed to load links for node:", error);
      set({ loadingLinks: false });
    }
  },

  createLink: async (linkData: CreateLinkData) => {
    const newLink = await db.createLink(linkData);
    set((state) => ({ links: [...state.links, newLink] }));
    return newLink;
  },

  deleteLink: async (linkId: string) => {
    await db.deleteLink(linkId);
    set((state) => ({
      links: state.links.filter((l) => l.id !== linkId),
    }));
  },

  getLinksFromNode: (nodeId: string) => {
    return get().links.filter((link) => link.sourceNodeId === nodeId);
  },

  getLinksToNode: (nodeId: string) => {
    return get().links.filter((link) => link.targetNodeId === nodeId);
  },

  getBacklinks: (nodeId: string) => {
    const linksToNode = get().getLinksToNode(nodeId);
    const nodes = get().nodes;
    
    return linksToNode.map((link) => {
      const sourceNode = nodes.find((node) => node.id === link.sourceNodeId);
      return {
        sourceNode: sourceNode!,
        link,
      };
    }).filter((backlink) => backlink.sourceNode); // Filter out any missing nodes
  },

  getRelatedNodes: (nodeId: string) => {
    const linksFromNode = get().getLinksFromNode(nodeId);
    const linksToNode = get().getLinksToNode(nodeId);
    const nodes = get().nodes;
    
    const relatedNodeIds = new Set<string>();
    
    // Add target nodes from outgoing links
    linksFromNode.forEach((link) => relatedNodeIds.add(link.targetNodeId));
    
    // Add source nodes from incoming links
    linksToNode.forEach((link) => relatedNodeIds.add(link.sourceNodeId));
    
    return Array.from(relatedNodeIds)
      .map((id) => nodes.find((node) => node.id === id))
      .filter((node): node is Node => node !== undefined);
  },

  // Tags state
  allTags: [],
  tagStats: new Map(),
  loadingTags: false,

  loadTags: async () => {
    set({ loadingTags: true });
    try {
      const tags = await db.getAllTags();
      const stats = await db.getTagStats();
      const tagStatsMap = new Map(stats.map(({ tag, count }) => [tag, count]));
      set({ allTags: tags, tagStats: tagStatsMap, loadingTags: false });
    } catch (error) {
      console.error("Failed to load tags:", error);
      set({ loadingTags: false });
    }
  },

  getNodesByTag: async (tag: string) => {
    return db.getNodesByTag(tag);
  },

  getRelatedNodesByTags: async (nodeId: string, minSharedTags: number = 1) => {
    return db.getRelatedNodesByTags(nodeId, minSharedTags);
  },

  getTagStats: async () => {
    return db.getTagStats();
  },

  getMostUsedTags: (limit: number) => {
    const stats = get().tagStats;
    return Array.from(stats.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([tag]) => tag);
  },

  searchTags: (query: string) => {
    const allTags = get().allTags;
    const lowerQuery = query.toLowerCase();
    return allTags.filter(tag => tag.toLowerCase().includes(lowerQuery));
  },

  // Habits state
  habits: [],
  loadingHabits: false,
  userId: null,

  setUserId: (userId: string) => set({ userId }),

  loadHabits: async () => {
    const userId = get().userId;
    if (!userId) return;

    set({ loadingHabits: true });
    try {
      const habits = await HabitService.getActiveHabitsWithProgress(userId);
      set({ habits, loadingHabits: false });
    } catch (error) {
      console.error("Failed to load habits:", error);
      set({ loadingHabits: false });
    }
  },

  createHabit: async (input: CreateHabitInput) => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    const habit = await HabitService.createHabit(userId, input);
    await get().loadHabits(); // Reload to get progress data
    return habit;
  },

  updateHabit: async (id: string, updates: UpdateHabitInput) => {
    await HabitService.updateHabit(id, updates);
    await get().loadHabits();
  },

  deleteHabit: async (id: string) => {
    await HabitService.deleteHabit(id);
    set((state) => ({
      habits: state.habits.filter((h) => h.id !== id),
    }));
  },

  completeHabit: async (habitId: string, notes?: string) => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    await HabitService.completeHabit(userId, habitId, notes);

    // Find the habit to get its category
    const habit = get().habits.find((h) => h.id === habitId);
    const category = habit?.tags?.[0]; // Use first tag as category

    // Award XP
    await get().awardHabitXP(habitId, category);

    // Update snapshot
    await XPService.updateDailySnapshot(userId, { habitsCompleted: 1 });

    // Reload habits to get updated progress
    await get().loadHabits();

    // Reload gamification to get updated stats
    await get().loadGamification();
  },

  uncompleteHabit: async (habitId: string) => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    await HabitService.uncompleteHabit(userId, habitId);
    await get().loadHabits();
  },

  getHabitsDueToday: () => {
    return get().habits.filter((h) => h.isDueToday);
  },

  // Gamification state
  userStats: null,
  categoryStats: [],
  momentumData: [],
  loadingGamification: false,

  loadGamification: async () => {
    const userId = get().userId;
    if (!userId) return;

    set({ loadingGamification: true });
    try {
      const userStats = await XPService.getUserStats(userId);
      const categoryStats = await XPService.getCategoryStats(userId);
      const momentumData = await XPService.getMomentumData(userId, 30);

      set({
        userStats,
        categoryStats,
        momentumData,
        loadingGamification: false,
      });
    } catch (error) {
      console.error("Failed to load gamification:", error);
      set({ loadingGamification: false });
    }
  },

  awardHabitXP: async (habitId: string, category?: string) => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    const reward = await XPService.awardHabitXP(userId, habitId, category);
    await get().loadGamification();
    return reward;
  },

  awardTaskXP: async (taskId: string, category?: string) => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    const reward = await XPService.awardTaskXP(userId, taskId, category);
    await get().loadGamification();
    return reward;
  },

  awardPomodoroXP: async (pomodoroId: string, category?: string) => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    const reward = await XPService.awardPomodoroXP(userId, pomodoroId, category);

    // Update daily snapshot
    await XPService.updateDailySnapshot(userId, { pomodorosCompleted: 1 });

    await get().loadGamification();
    return reward;
  },

  updateStreak: async (currentStreak: number) => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    await XPService.updateStreak(userId, currentStreak);
    await get().loadGamification();
  },

  getLevelProgress: async () => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    return XPService.getLevelProgress(userId);
  },

  refreshMomentumData: async (days: number = 30) => {
    const userId = get().userId;
    if (!userId) return;

    const momentumData = await XPService.getMomentumData(userId, days);
    set({ momentumData });
  },

  // Tasks state
  tasks: [],
  loadingTasks: false,
  tasksModalOpen: false,

  loadTasks: async () => {
    const userId = get().userId;
    if (!userId) return;

    set({ loadingTasks: true });
    try {
      const tasks = await db.getAllTasks(userId);
      set({ tasks, loadingTasks: false });
    } catch (error) {
      console.error("Failed to load tasks:", error);
      set({ loadingTasks: false });
    }
  },

  createTask: async (input: CreateTaskInput) => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    const task = await TaskService.createTask(userId, input);
    set({ tasks: [...get().tasks, task] });
    return task;
  },

  updateTask: async (id: string, updates: UpdateTaskInput) => {
    await TaskService.updateTask(id, updates);
    await get().loadTasks();
  },

  deleteTask: async (id: string) => {
    await TaskService.deleteTask(id);
    set({ tasks: get().tasks.filter((t) => t.id !== id) });
  },

  toggleTaskStatus: async (id: string) => {
    await TaskService.toggleTaskStatus(id);

    // Check if task is recurring and create next occurrence
    const task = await db.getTask(id);
    if (task && task.status === 'done' && task.recurrence !== 'none') {
      await TaskService.completeRecurringTask(id);
    }

    await get().loadTasks();
  },

  updateTaskStatus: async (id: string, status: TaskStatus) => {
    await get().updateTask(id, { status });
  },

  updateTaskPriority: async (id: string, priority: TaskPriority) => {
    await get().updateTask(id, { priority });
  },

  getTaskViews: async () => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    return TaskService.getTaskViews(userId);
  },

  getTasksForToday: () => {
    const userId = get().userId;
    if (!userId) return [];

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    return get().tasks.filter(
      (task) =>
        !task.isArchived &&
        task.status !== 'done' &&
        task.dueDate &&
        (task.dueDate <= todayEnd || task.dueDate < todayStart)
    );
  },

  getTasksForWeek: async () => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    return TaskService.getTasksForWeek(userId);
  },

  getOverdueTasks: () => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return get().tasks.filter(
      (task) =>
        !task.isArchived &&
        task.status !== 'done' &&
        task.dueDate &&
        task.dueDate < todayStart
    );
  },

  addSubtask: async (parentId: string, title: string) => {
    const userId = get().userId;
    if (!userId) throw new Error("User ID not set");

    const subtask = await TaskService.addSubtask(userId, parentId, title);
    set({ tasks: [...get().tasks, subtask] });
    return subtask;
  },

  getSubtasks: async (parentId: string) => {
    return db.getSubtasks(parentId);
  },

  linkTaskToNode: async (taskId: string, nodeId: string) => {
    await TaskService.linkTaskToNode(taskId, nodeId);
    await get().loadTasks();
  },

  unlinkTaskFromNode: async (taskId: string, nodeId: string) => {
    await TaskService.unlinkTaskFromNode(taskId, nodeId);
    await get().loadTasks();
  },

  getLinkedTasks: (nodeId: string) => {
    return get().tasks.filter((task) => task.linkedNodeIds.includes(nodeId));
  },

  toggleTasksModal: () => {
    set({ tasksModalOpen: !get().tasksModalOpen });
  },

  setTasksModalOpen: (open: boolean) => {
    set({ tasksModalOpen: open });
  },
}));
