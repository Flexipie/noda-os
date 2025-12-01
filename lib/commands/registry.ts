"use client";

import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { ModuleService, CORE_MODULES } from "@/lib/modules/service";
import { resetDatabase } from "@/lib/db/reset";
import {
  FileText,
  ListTodo,
  FolderPlus,
  Pin,
  Archive,
  Trash2,
  FolderInput,
  Search,
  Home,
  Keyboard,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  Timer,
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  PlusSquare,
  RefreshCw,
  Database,
  Tag,
  Hash,
  Network,
  Sparkles,
} from "lucide-react";
import type { Command, NodeCommand } from "./types";
import { NodeIcon } from "@/components/nodes/NodeIcon";
import type { Node } from "@/lib/types";

/**
 * Get all action commands
 */
export function useActionCommands(onShowShortcuts?: () => void): Command[] {
  const router = useRouter();
  const { addNode, currentParentId, zenMode, toggleZenMode, toggleQuickCapture, voiceRecordingActive, startVoiceRecording, stopVoiceRecording, pomodoroState, startPomodoro, pausePomodoro, resumePomodoro, resetPomodoro, skipPomodoro, allTags, getMostUsedTags, toggleTasksModal, setAIChatOpen } = useStore();

  return [
    // AI Chat command
    {
      id: "ai-chat",
      label: "Open AI Assistant",
      icon: Sparkles,
      category: "quick" as const,
      keywords: ["ai", "chat", "assistant", "ask", "gpt", "claude"],
      shortcut: "⌘Shift+A",
      action: () => {
        setAIChatOpen(true);
      },
    },
    // Quick capture command
    {
      id: "quick-capture",
      label: "Quick Capture",
      icon: PlusSquare,
      category: "quick" as const,
      keywords: ["quick", "capture", "file", "idea", "jot", "add"],
      shortcut: "⌘H",
      action: () => {
        toggleQuickCapture();
      },
    },
    // Tasks commands
    {
      id: "open-tasks",
      label: "Open Tasks",
      icon: ListTodo,
      category: "quick" as const,
      keywords: ["tasks", "todo", "open", "show", "view"],
      action: () => {
        toggleTasksModal();
      },
    },
    {
      id: "new-task",
      label: "New Task",
      icon: ListTodo,
      category: "quick" as const,
      keywords: ["new", "task", "todo", "create", "add"],
      action: () => {
        toggleTasksModal();
      },
    },
    // Create commands
    {
      id: "create-file",
      label: "Create New File",
      icon: FileText,
      category: "quick" as const,
      keywords: ["new", "file", "create", "add", "note", "document"],
      shortcut: "⌘N",
      action: async () => {
        const node = await addNode({
          type: "file",
          title: "Untitled File",
          content: "",
          parentId: currentParentId,
        });
        router.push(`/node/${node.id}`);
      },
    },
    {
      id: "create-todo-file",
      label: "Create New Todo File",
      icon: ListTodo,
      category: "quick" as const,
      keywords: ["new", "file", "task", "create", "add", "checklist", "todo"],
      shortcut: "⌘T",
      action: async () => {
        const node = await addNode({
          type: "file",
          title: "Untitled Todo File",
          content: JSON.stringify({ items: [] }),
          parentId: currentParentId,
        });
        router.push(`/node/${node.id}`);
      },
    },
    {
      id: "create-folder",
      label: "Create New Folder",
      icon: FolderPlus,
      category: "quick" as const,
      keywords: ["new", "folder", "create", "add", "directory"],
      shortcut: "⌘F",
      action: async () => {
        const node = await addNode({
          type: "folder",
          title: "Untitled Folder",
          parentId: currentParentId,
        });
        router.push(`/node/${node.id}`);
      },
    },
    // Navigation commands
    {
      id: "go-home",
      label: "Go to Home",
      icon: Home,
      category: "actions" as const,
      keywords: ["home", "root", "go", "navigate"],
      shortcut: "⌘Shift+H",
      action: () => {
        router.push("/");
      },
    },
    // Search command
    {
      id: "search",
      label: "Search All Nodes",
      icon: Search,
      category: "actions" as const,
      keywords: ["search", "find", "look"],
      shortcut: "⌘K",
      action: () => {
        // This is handled by the command palette itself
      },
    },
    // Shortcuts command
    {
      id: "show-shortcuts",
      label: "Show Keyboard Shortcuts",
      icon: Keyboard,
      category: "actions" as const,
      keywords: ["shortcuts", "keyboard", "keys", "help"],
      shortcut: "⌘J",
      action: () => {
        onShowShortcuts?.();
      },
    },
    // Zen mode command
    {
      id: "toggle-zen-mode",
      label: zenMode ? "Exit Zen Mode" : "Enter Zen Mode",
      icon: zenMode ? EyeOff : Eye,
      category: "actions" as const,
      keywords: ["zen", "focus", "distraction", "minimal", "calm"],
      shortcut: "⌘\\",
      action: () => {
        toggleZenMode();
      },
    },
    // Voice capture command
    {
      id: "toggle-voice-capture",
      label: voiceRecordingActive ? "Stop Voice Recording" : "Start Voice Recording",
      icon: voiceRecordingActive ? MicOff : Mic,
      category: "actions" as const,
      keywords: ["voice", "record", "audio", "speak", "dictate", "transcribe"],
      shortcut: "⌘Shift+V",
      action: () => {
        if (voiceRecordingActive) {
          stopVoiceRecording();
        } else {
          startVoiceRecording();
        }
      },
    },
    // Pomodoro commands
    {
      id: "pomodoro-start",
      label: "Start Pomodoro",
      icon: Timer,
      category: "actions" as const,
      keywords: ["pomodoro", "timer", "focus", "work"],
      shortcut: "⌘Shift+P",
      action: () => {
        startPomodoro();
      },
    },
    {
      id: "pomodoro-pause-resume",
      label: pomodoroState.isRunning ? "Pause Pomodoro" : "Resume Pomodoro",
      icon: pomodoroState.isRunning ? Pause : Play,
      category: "actions" as const,
      keywords: ["pomodoro", "pause", "resume", "timer"],
      action: () => {
        if (pomodoroState.isRunning) {
          pausePomodoro();
        } else {
          resumePomodoro();
        }
      },
    },
    {
      id: "pomodoro-skip",
      label: "Skip Pomodoro",
      icon: SkipForward,
      category: "actions" as const,
      keywords: ["pomodoro", "skip", "next", "timer"],
      action: () => {
        skipPomodoro();
      },
    },
    {
      id: "pomodoro-reset",
      label: "Reset Pomodoro",
      icon: RotateCcw,
      category: "actions" as const,
      keywords: ["pomodoro", "reset", "stop", "timer"],
      action: () => {
        resetPomodoro();
      },
    },
    // Module navigation commands
    ...CORE_MODULES
      .filter(module => module.autoCreate)
      .map(module => ({
        id: `go-to-${module.id}`,
        label: `Go to ${module.name}`,
        icon: FolderInput,
        category: "actions" as const,
        keywords: ["go", "navigate", "module", module.id, module.name.toLowerCase()],
        action: async () => {
          const moduleFolder = await ModuleService.getModuleFolder(module.id);
          if (moduleFolder) {
            router.push(`/node/${moduleFolder.id}`);
          }
        },
      })),
    // Module-specific creation commands
    ...CORE_MODULES
      .filter(module => module.autoCreate)
      .flatMap(module => [
        {
          id: `create-note-in-${module.id}`,
          label: `Create Note in ${module.name}`,
          icon: FileText,
          category: "quick" as const,
          keywords: ["create", "file", module.id, module.name.toLowerCase(), "in"],
          action: async () => {
            const moduleFolder = await ModuleService.getModuleFolder(module.id);
            const parentId = moduleFolder?.id || currentParentId;
            const node = await addNode({
              type: "file",
              title: "Untitled Note",
              content: "",
              parentId: parentId,
              tags: [`module:${module.id}`],
            });
            router.push(`/node/${node.id}`);
          },
        },
        {
          id: `create-todo-in-${module.id}`,
          label: `Create Todo in ${module.name}`,
          icon: ListTodo,
          category: "quick" as const,
          keywords: ["create", "file", "task", module.id, module.name.toLowerCase(), "in"],
          action: async () => {
            const moduleFolder = await ModuleService.getModuleFolder(module.id);
            const parentId = moduleFolder?.id || currentParentId;
            const node = await addNode({
              type: "file",
              title: "Untitled Todo",
              content: JSON.stringify({ items: [] }),
              parentId: parentId,
              tags: [`module:${module.id}`],
            });
            router.push(`/node/${node.id}`);
          },
        }
      ]),
    // Template commands
    {
      id: "create-daily-journal",
      label: "Create Daily Journal",
      icon: FileText,
      category: "quick" as const,
      keywords: ["daily", "journal", "template", "reflection"],
      action: async () => {
        const todayFolder = await ModuleService.getModuleFolder("today");
        const parentId = todayFolder?.id || currentParentId;
        const today = new Date().toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });
        const node = await addNode({
          type: "file",
          title: `Daily Journal - ${today}`,
          content: `# Daily Journal - ${today}\n\n## Morning Intentions\n- \n\n## Today's Focus\n- \n\n## Reflections\n\n## Gratitude\n- \n- \n- \n\n## Tomorrow's Priority\n- `,
          parentId: parentId,
          tags: ["daily", "journal", "template"],
        });
        router.push(`/node/${node.id}`);
      },
    },
    {
      id: "create-meeting-notes",
      label: "Create Meeting Notes",
      icon: FileText,
      category: "quick" as const,
      keywords: ["meeting", "notes", "template", "agenda"],
      action: async () => {
        const workFolder = await ModuleService.getModuleFolder("work");
        const parentId = workFolder?.id || currentParentId;
        const node = await addNode({
          type: "file",
          title: "Meeting Notes",
          content: `# Meeting Notes\n\n**Date:** ${new Date().toLocaleDateString()}\n**Attendees:** \n**Purpose:** \n\n## Agenda\n- \n\n## Discussion\n\n## Action Items\n- [ ] \n\n## Next Steps\n- `,
          parentId: parentId,
          tags: ["meeting", "work", "template"],
        });
        router.push(`/node/${node.id}`);
      },
    },
    {
      id: "create-project-plan",
      label: "Create Project Plan",
      icon: FileText,
      category: "quick" as const,
      keywords: ["project", "plan", "template", "goal"],
      action: async () => {
        const projectsFolder = await ModuleService.getModuleFolder("projects");
        const parentId = projectsFolder?.id || currentParentId;
        const node = await addNode({
          type: "file",
          title: "Project Plan",
          content: `# Project Plan\n\n## Overview\n**Goal:** \n**Timeline:** \n**Status:** Planning\n\n## Objectives\n- \n\n## Key Milestones\n- [ ] \n\n## Resources Needed\n- \n\n## Success Metrics\n- \n\n## Next Actions\n- [ ] `,
          parentId: parentId,
          tags: ["project", "planning", "template"],
        });
        router.push(`/node/${node.id}`);
      },
    },
    // Database management commands
    {
      id: "reset-database",
      label: "Reset Database & Initialize Modules",
      icon: RefreshCw,
      category: "actions" as const,
      keywords: ["reset", "database", "clear", "modules", "fresh"],
      action: async () => {
        if (confirm("This will clear all your data and create fresh module structure. Are you sure?")) {
          await resetDatabase();
        }
      },
    },
    // Tag search commands - show most used tags
    ...getMostUsedTags(10).map(tag => ({
      id: `tag-${tag}`,
      label: `Show tag: #${tag}`,
      icon: Tag,
      category: "actions" as const,
      keywords: ["tag", "search", tag, "#"],
      action: () => {
        router.push(`/tag/${encodeURIComponent(tag)}`);
      },
    })),
    // Graph view command
    {
      id: "graph-view",
      label: "Open Graph View",
      icon: Network,
      category: "actions" as const,
      keywords: ["graph", "network", "view", "visual", "map", "connections"],
      action: () => {
        router.push("/graph");
      },
    },
  ];
}

/**
 * Get node commands (searchable nodes)
 */
export function useNodeCommands(): NodeCommand[] {
  const router = useRouter();
  const { nodes } = useStore();

  return nodes
    .filter((node) => !node.isArchived)
    .map((node) => ({
      id: `node-${node.id}`,
      label: node.title,
      icon: NodeIcon as any,
      category: "nodes" as const,
      nodeId: node.id,
      nodeType: node.type,
      tags: node.tags,
      content: node.content,
      action: () => {
        router.push(`/node/${node.id}`);
      },
    }));
}

/**
 * Build folder path for display
 */
function getFolderPath(folderId: string | null, nodes: Node[]): string {
  if (!folderId) return "Root";

  const path: string[] = [];
  let currentId: string | null = folderId;

  while (currentId) {
    const node = nodes.find((n) => n.id === currentId);
    if (!node) break;
    path.unshift(node.title);
    currentId = node.parentId ?? null;
  }

  return path.length > 0 ? path.join(" / ") : "Root";
}

/**
 * Check if targetId is a descendant of sourceId
 */
function isDescendant(sourceId: string, targetId: string, nodes: Node[]): boolean {
  if (sourceId === targetId) return true;

  const target = nodes.find((n) => n.id === targetId);
  if (!target || !target.parentId) return false;

  return isDescendant(sourceId, target.parentId, nodes);
}

/**
 * Get move commands for the current node
 */
export function useMoveCommands(): Command[] {
  const params = useParams();
  const { nodes, moveNode } = useStore();
  const currentNodeId = params?.id as string | undefined;

  if (!currentNodeId) return [];

  const currentNode = nodes.find((n) => n.id === currentNodeId);
  if (!currentNode) return [];

  // Get all folders except:
  // 1. The current node itself
  // 2. Descendants of the current node (can't move into itself or children)
  // 3. Already in this folder (current parent)
  const availableFolders = nodes.filter((node) => {
    if (node.isArchived) return false;
    if (node.type !== "folder") return false;
    if (node.id === currentNodeId) return false;
    if (currentNode.type === "folder" && isDescendant(currentNodeId, node.id, nodes)) return false;
    return true;
  });

  // Add "Move to Root" option
  const moveCommands: Command[] = [];

  if (currentNode.parentId !== null) {
    moveCommands.push({
      id: "move-to-root",
      label: "Move to Root",
      icon: Home,
      category: "actions" as const,
      keywords: ["move", "root", "top", "home"],
      action: async () => {
        await moveNode(currentNodeId, null);
      },
    });
  }

  // Add commands for each folder
  availableFolders.forEach((folder) => {
    // Skip if already in this folder
    if (folder.id === currentNode.parentId) return;

    const folderPath = getFolderPath(folder.id, nodes);

    moveCommands.push({
      id: `move-to-${folder.id}`,
      label: `Move to ${folderPath}`,
      icon: FolderInput,
      category: "actions" as const,
      keywords: ["move", "to", folder.title, ...folderPath.split(" / ")],
      action: async () => {
        await moveNode(currentNodeId, folder.id);
      },
    });
  });

  return moveCommands;
}

/**
 * Filter commands by search query
 */
export function filterCommands(
  commands: (Command | NodeCommand)[],
  query: string
): (Command | NodeCommand)[] {
  if (!query.trim()) return commands;

  const lowerQuery = query.toLowerCase();

  return commands.filter((cmd) => {
    // Check label
    if (cmd.label.toLowerCase().includes(lowerQuery)) return true;

    // Check keywords for regular commands
    if ("keywords" in cmd && cmd.keywords) {
      if (cmd.keywords.some((k) => k.toLowerCase().includes(lowerQuery))) {
        return true;
      }
    }

    // Check tags and content for node commands
    if ("nodeType" in cmd) {
      const nodeCmd = cmd as NodeCommand;
      if (nodeCmd.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery))) {
        return true;
      }
      if (nodeCmd.content?.toLowerCase().includes(lowerQuery)) {
        return true;
      }
    }

    return false;
  });
}

/**
 * Group commands by category
 */
export function groupCommandsByCategory(
  commands: (Command | NodeCommand)[]
): Record<string, (Command | NodeCommand)[]> {
  const grouped: Record<string, (Command | NodeCommand)[]> = {
    quick: [],
    actions: [],
    nodes: [],
  };

  commands.forEach((cmd) => {
    grouped[cmd.category].push(cmd);
  });

  return grouped;
}
