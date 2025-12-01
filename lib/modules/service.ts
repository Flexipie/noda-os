"use client";

import * as db from "@/lib/db";
import type { Node } from "@/lib/types";

/**
 * Module configurations based on your vision
 */
export interface ModuleConfig {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  autoCreate: boolean;
  template?: {
    defaultNodes: Array<{
      type: 'file' | 'folder';
      title: string;
      content?: string;
      tags?: string[];
    }>;
  };
}

export const CORE_MODULES: ModuleConfig[] = [
  {
    id: "today",
    name: "Today",
    description: "Daily dashboard with todos, calendar integration, rituals",
    icon: "📅",
    color: "#3B82F6", // blue
    autoCreate: true,
    template: {
      defaultNodes: [
        {
          type: "file",
          title: "Daily Journal",
          content: JSON.stringify({
            type: "doc",
            content: [
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Today's Focus" }] },
              { type: "paragraph" },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Reflections" }] },
              { type: "paragraph" },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Gratitude" }] },
              { type: "bulletList", content: [
                { type: "listItem", content: [{ type: "paragraph" }] },
                { type: "listItem", content: [{ type: "paragraph" }] },
                { type: "listItem", content: [{ type: "paragraph" }] }
              ]}
            ]
          }),
          tags: ["journal", "daily"]
        },
        {
          type: "file",
          title: "Today's Tasks",
          content: JSON.stringify({ items: [] }),
          tags: ["tasks", "today"]
        }
      ]
    }
  },
  {
    id: "projects",
    name: "Projects",
    description: "All ongoing goals and work items",
    icon: "🏗",
    color: "#10B981", // green
    autoCreate: true,
    template: {
      defaultNodes: [
        {
          type: "file",
          title: "Project Ideas",
          content: JSON.stringify({
            type: "doc",
            content: [
              { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Project Ideas" }] },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Active Projects" }] },
              { type: "paragraph" },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Future Projects" }] },
              { type: "paragraph" },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Completed Projects" }] },
              { type: "paragraph" }
            ]
          }),
          tags: ["projects", "planning"]
        }
      ]
    }
  },
  {
    id: "knowledge",
    name: "Knowledge",
    description: "Long-term learning vault with notes, summaries, ideas",
    icon: "🧠",
    color: "#8B5CF6", // purple
    autoCreate: true,
    template: {
      defaultNodes: [
        {
          type: "folder",
          title: "Learning Notes"
        },
        {
          type: "folder",
          title: "Reference"
        }
      ]
    }
  },
  {
    id: "health",
    name: "Health",
    description: "Track workouts, meals, habits, wellness",
    icon: "💪",
    color: "#EF4444", // red
    autoCreate: true,
    template: {
      defaultNodes: [
        {
          type: "file",
          title: "Health Goals",
          content: JSON.stringify({
            type: "doc",
            content: [
              { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Health Goals" }] },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Fitness" }] },
              { type: "paragraph" },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Nutrition" }] },
              { type: "paragraph" },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Wellness" }] },
              { type: "paragraph" }
            ]
          }),
          tags: ["health", "goals"]
        },
        {
          type: "file",
          title: "Daily Health Habits",
          content: JSON.stringify({ items: [] }),
          tags: ["health", "habits"]
        }
      ]
    }
  },
  {
    id: "reading",
    name: "Reading",
    description: "Book summaries, saved links, media notes",
    icon: "📚",
    color: "#F59E0B", // amber
    autoCreate: true,
    template: {
      defaultNodes: [
        {
          type: "folder",
          title: "Currently Reading"
        },
        {
          type: "folder",
          title: "Book Notes"
        },
        {
          type: "file",
          title: "Reading List",
          content: JSON.stringify({
            type: "doc",
            content: [
              { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Reading List" }] },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Up Next" }] },
              { type: "paragraph" },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Want to Read" }] },
              { type: "paragraph" },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Completed" }] },
              { type: "paragraph" }
            ]
          }),
          tags: ["reading", "list"]
        }
      ]
    }
  },
  {
    id: "work",
    name: "Work",
    description: "Professional notes, meeting notes, career",
    icon: "💼",
    color: "#6B7280", // gray
    autoCreate: true,
    template: {
      defaultNodes: [
        {
          type: "folder",
          title: "Meeting Notes"
        },
        {
          type: "folder",
          title: "Projects"
        },
        {
          type: "file",
          title: "Work Journal",
          content: JSON.stringify({
            type: "doc",
            content: [
              { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Work Journal" }] },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Current Focus" }] },
              { type: "paragraph" },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Achievements" }] },
              { type: "paragraph" },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Learning" }] },
              { type: "paragraph" }
            ]
          }),
          tags: ["work", "journal"]
        }
      ]
    }
  },
  {
    id: "habits",
    name: "Habits",
    description: "Build and track daily routines and habits",
    icon: "🔄",
    color: "#EC4899", // pink
    autoCreate: true,
    template: {
      defaultNodes: [
        {
          type: "file",
          title: "Getting Started with Habits",
          content: JSON.stringify({
            type: "doc",
            content: [
              { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Welcome to Habits" }] },
              { type: "paragraph", content: [{ type: "text", text: "Track your daily routines and build consistency. Click the + button below to create your first habit." }] },
              { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Tips for Success" }] },
              { type: "bulletList", content: [
                { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Start small - begin with 1-3 habits" }] }] },
                { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Be specific - \"Exercise for 20 minutes\" vs \"Exercise\"" }] }] },
                { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Use tags to categorize (#health, #learning, etc.)" }] }] },
                { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Track your streaks and celebrate milestones" }] }] }
              ]}
            ]
          }),
          tags: ["habits", "guide"]
        }
      ]
    }
  },
  {
    id: "inbox",
    name: "Inbox",
    description: "Quick capture landing place for all new inputs",
    icon: "⚡",
    color: "#06B6D4", // cyan
    autoCreate: true,
    template: {
      defaultNodes: [
        {
          type: "file",
          title: "Quick Notes",
          content: JSON.stringify({
            type: "doc",
            content: [
              { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Quick Notes" }] },
              { type: "paragraph", content: [{ type: "text", text: "This is your inbox for quick captures that need processing." }] }
            ]
          }),
          tags: ["inbox", "processing"]
        }
      ]
    }
  },
  {
    id: "archive",
    name: "Archive",
    description: "Archived items and completed projects",
    icon: "📦",
    color: "#9CA3AF", // gray-400
    autoCreate: false, // Archive is created as needed
  }
];

/**
 * Module service for managing automatic folder creation and organization
 */
export class ModuleService {
  /**
   * Initialize all core modules on first app load
   */
  static async initializeCoreModules(): Promise<void> {
    try {
      // Check if modules are already initialized
      const existingNodes = await db.getAllNodes();
      const existingModuleNames = new Set(existingNodes.map(n => n.title));

      for (const module of CORE_MODULES) {
        if (!module.autoCreate) continue;
        
        // Skip if module folder already exists
        if (existingModuleNames.has(module.name)) continue;

        // Create the module folder
        const moduleFolder = await db.createNode({
          type: 'folder',
          title: module.name,
          parentId: null, // Root level
          tags: [`module:${module.id}`],
          content: module.description,
        });

        // Create default nodes if specified
        if (module.template?.defaultNodes) {
          for (const nodeTemplate of module.template.defaultNodes) {
            await db.createNode({
              type: nodeTemplate.type,
              title: nodeTemplate.title,
              content: nodeTemplate.content || '',
              parentId: moduleFolder.id,
              tags: nodeTemplate.tags || [],
            });
          }
        }

        console.log(`Initialized module: ${module.name}`);
      }
    } catch (error) {
      console.error('Failed to initialize core modules:', error);
    }
  }

  /**
   * Get module config by ID
   */
  static getModuleConfig(moduleId: string): ModuleConfig | undefined {
    return CORE_MODULES.find(m => m.id === moduleId);
  }

  /**
   * Find module folder by module ID
   */
  static async getModuleFolder(moduleId: string): Promise<Node | null> {
    try {
      const nodes = await db.getAllNodes();
      const moduleTag = `module:${moduleId}`;

      return nodes.find(n =>
        n.type === 'folder' &&
        n.tags?.includes(moduleTag) &&
        n.parentId === null
      ) || null;
    } catch (error) {
      console.error('Failed to get module folder:', error);
      return null;
    }
  }

  /**
   * Create a new item in a specific module
   */
  static async createInModule(
    moduleId: string, 
    nodeData: Omit<Node, "id" | "createdAt" | "updatedAt" | "parentId">
  ): Promise<Node | null> {
    try {
      const moduleFolder = await this.getModuleFolder(moduleId);
      if (!moduleFolder) {
        throw new Error(`Module folder not found: ${moduleId}`);
      }

      return await db.createNode({
        ...nodeData,
        parentId: moduleFolder.id,
        tags: [...(nodeData.tags || []), `module:${moduleId}`],
      });
    } catch (error) {
      console.error('Failed to create node in module:', error);
      return null;
    }
  }

  /**
   * Auto-organize a node into the appropriate module based on content and tags
   */
  static suggestModule(node: Node): string | null {
    const content = (node.content || '').toLowerCase();
    const tags = (node.tags || []).map(t => t.toLowerCase());
    const title = node.title.toLowerCase();
    
    // Health keywords
    if (tags.some(t => ['health', 'fitness', 'workout', 'nutrition', 'wellness'].includes(t)) ||
        content.includes('workout') || content.includes('exercise') || content.includes('health')) {
      return 'health';
    }
    
    // Reading keywords
    if (tags.some(t => ['reading', 'book', 'article', 'research'].includes(t)) ||
        content.includes('book') || content.includes('reading') || title.includes('read')) {
      return 'reading';
    }
    
    // Work keywords
    if (tags.some(t => ['work', 'meeting', 'project', 'career'].includes(t)) ||
        content.includes('meeting') || content.includes('project') || title.includes('work')) {
      return 'work';
    }
    
    // Project keywords
    if (tags.some(t => ['project', 'goal', 'plan'].includes(t)) ||
        content.includes('project') || content.includes('goal') || title.includes('project')) {
      return 'projects';
    }
    
    // Knowledge keywords
    if (tags.some(t => ['learning', 'knowledge', 'note', 'reference'].includes(t)) ||
        content.includes('learn') || content.includes('study') || title.includes('note')) {
      return 'knowledge';
    }
    
    // Today keywords
    if (tags.some(t => ['today', 'daily', 'journal', 'task'].includes(t)) ||
        content.includes('today') || content.includes('daily') || title.includes('today')) {
      return 'today';
    }
    
    // Default to inbox for uncertain items
    return 'inbox';
  }
}