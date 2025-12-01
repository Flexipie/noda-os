/**
 * Core Node type - the fundamental unit in Noda OS
 * Everything is a Node: folders and files
 * Files use block-based content (Tiptap JSON, todo lists, etc.)
 */
export interface Node {
  id: string;
  type: "folder" | "file";
  title: string;
  content?: string; // Tiptap JSON, todo JSON, or any content format
  parentId?: string | null; // null => root
  tags?: string[];
  orderIndex?: number | null; // manual ordering within parent
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
  isArchived?: boolean;
  isPinned?: boolean; // for quick access
}

/**
 * Todo item within a todo node
 */
export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  due?: string | null; // ISO timestamp
}

/**
 * Todo content structure
 */
export interface TodoContent {
  items: TodoItem[];
}

/**
 * Folder view preferences
 */
export interface FolderPrefs {
  sort: "updatedAt" | "title" | "manual";
  filter?: {
    type?: Node["type"];
    tags?: string[];
  };
}

/**
 * Node type discriminators for type narrowing
 */
export type FolderNode = Node & { type: "folder" };
export type FileNode = Node & { type: "file" };

// Legacy types - removed, use FileNode instead

/**
 * Pomodoro timer state
 */
export interface PomodoroState {
  mode: "work" | "shortBreak" | "longBreak" | "idle";
  timeRemaining: number; // seconds
  isRunning: boolean;
  completedPomodoros: number;
}

/**
 * Pomodoro timer settings
 */
export interface PomodoroSettings {
  workDuration: number; // minutes (default 25)
  shortBreakDuration: number; // minutes (default 5)
  longBreakDuration: number; // minutes (default 15)
  pomodorosUntilLongBreak: number; // (default 4)
  autoStartBreaks: boolean; // auto-start breaks after work
  autoStartWork: boolean; // auto-start work after breaks
  soundEnabled: boolean; // play sound when timer completes
}

/**
 * Link between nodes - represents relationships and connections
 */
export interface NodeLink {
  id: string;
  userId: string;
  sourceNodeId: string;
  targetNodeId: string;
  linkType: LinkType;
  contextText?: string; // Text around the link for context
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

/**
 * Types of relationships between nodes
 */
export type LinkType = 'reference' | 'depends_on' | 'inspired_by' | 'contradicts' | 'extends';

/**
 * Link creation data
 */
export interface CreateLinkData {
  sourceNodeId: string;
  targetNodeId: string;
  linkType?: LinkType;
  contextText?: string;
}

/**
 * Backlink information for a node
 */
export interface BacklinkInfo {
  sourceNode: Node;
  link: NodeLink;
}
