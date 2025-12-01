/**
 * Command patterns for natural language parsing
 */

export interface CommandPattern {
  pattern: RegExp;
  parse: (match: RegExpMatchArray) => ParsedCommand;
  examples: string[];
}

export interface ParsedCommand {
  action: CommandAction;
  type?: NodeType;
  target?: string; // For fuzzy search
  location?: string[]; // Path array
  destination?: string[]; // For move commands
  tags?: string[];
  content?: string; // For quick capture commands
  raw: string; // Original input
}

export type CommandAction =
  | "create"
  | "delete"
  | "navigate"
  | "move"
  | "tag"
  | "archive"
  | "open"
  | "show"
  | "find";

export type NodeType = "file" | "folder";

/**
 * Parse path string into array
 * Examples:
 *   "Projects/Work" → ["Projects", "Work"]
 *   "Projects" → ["Projects"]
 */
export function parsePath(pathString: string): string[] {
  return pathString
    .split("/")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Command patterns in priority order
 */
export const commandPatterns: CommandPattern[] = [
  // Quick note with content in location: "quick note buy milk in Shopping"
  {
    pattern: /^(?:quick\s+note|qn)\s+(.+?)\s+in\s+(.+)$/i,
    parse: (match) => ({
      action: "create",
      type: "file",
      content: match[1].trim(),
      location: parsePath(match[2]),
      raw: match[0],
    }),
    examples: [
      "quick note buy milk in Shopping",
      "qn meeting notes in Work",
    ],
  },

  // Quick note with content: "quick note buy milk" or "qn buy milk"
  {
    pattern: /^(?:quick\s+note|qn)\s+(.+)$/i,
    parse: (match) => ({
      action: "create",
      type: "file",
      content: match[1].trim(),
      raw: match[0],
    }),
    examples: [
      "quick note buy milk",
      "qn remember to call john",
    ],
  },

  // Quick todo with content in location: "quick todo finish report in Work"
  {
    pattern: /^(?:quick\s+todo|qt|add\s+todo)\s+(.+?)\s+(?:in|to)\s+(.+)$/i,
    parse: (match) => ({
      action: "create",
      type: "file",
      content: match[1].trim(),
      location: parsePath(match[2]),
      raw: match[0],
    }),
    examples: [
      "quick todo finish report in Work",
      "qt buy groceries in Shopping",
      "add todo review PR to Work",
    ],
  },

  // Quick todo with content: "quick todo finish report" or "qt finish report"
  {
    pattern: /^(?:quick\s+todo|qt|add\s+todo)\s+(.+)$/i,
    parse: (match) => ({
      action: "create",
      type: "file",
      content: match[1].trim(),
      raw: match[0],
    }),
    examples: [
      "quick todo finish report",
      "qt buy groceries",
      "add todo review PR",
    ],
  },

  // Create with location: "create note in Projects/Work"
  {
    pattern: /^create\s+(note|todo|file|folder)\s+in\s+(.+)$/i,
    parse: (match) => ({
      action: "create",
      type: (match[1].toLowerCase() === "folder" ? "folder" : "file") as NodeType,
      location: parsePath(match[2]),
      raw: match[0],
    }),
    examples: [
      "create note in Projects",
      "create todo in Work/Tasks",
      "create file in Home",
      "create folder in Home",
    ],
  },

  // Create without location: "create note"
  {
    pattern: /^create\s+(note|todo|file|folder)$/i,
    parse: (match) => ({
      action: "create",
      type: (match[1].toLowerCase() === "folder" ? "folder" : "file") as NodeType,
      raw: match[0],
    }),
    examples: ["create note", "create todo", "create file", "create folder"],
  },

  // Delete by name: "delete Meeting Notes"
  {
    pattern: /^delete\s+(.+)$/i,
    parse: (match) => ({
      action: "delete",
      target: match[1],
      raw: match[0],
    }),
    examples: ["delete Meeting Notes", "delete Sprint Planning"],
  },

  // Archive by name: "archive Sprint Planning"
  {
    pattern: /^archive\s+(.+)$/i,
    parse: (match) => ({
      action: "archive",
      target: match[1],
      raw: match[0],
    }),
    examples: ["archive Sprint Planning", "archive Old Projects"],
  },

  // Navigate to path: "go to Projects/Work"
  {
    pattern: /^(?:go\s+to|open)\s+(.+)$/i,
    parse: (match) => ({
      action: "navigate",
      location: parsePath(match[1]),
      raw: match[0],
    }),
    examples: ["go to Projects/Work", "open Home", "go to Projects/Work/Q4"],
  },

  // Move node: "move Meeting Notes to Archive"
  {
    pattern: /^move\s+(.+?)\s+to\s+(.+)$/i,
    parse: (match) => ({
      action: "move",
      target: match[1],
      destination: parsePath(match[2]),
      raw: match[0],
    }),
    examples: [
      "move Meeting Notes to Archive",
      "move Sprint Planning to Projects/Work",
    ],
  },

  // Tag node: "tag Design Doc as important"
  {
    pattern: /^tag\s+(.+?)\s+as\s+(.+)$/i,
    parse: (match) => ({
      action: "tag",
      target: match[1],
      tags: match[2].split(/,\s*/).map((t) => t.trim()),
      raw: match[0],
    }),
    examples: [
      "tag Design Doc as important",
      "tag Meeting Notes as work, urgent",
    ],
  },

  // Show/Find queries: "show todos in Projects"
  {
    pattern: /^(?:show|find)\s+(note|todo|file|folder)s?\s+in\s+(.+)$/i,
    parse: (match) => ({
      action: "show",
      type: (match[1].toLowerCase() === "folder" ? "folder" : "file") as NodeType,
      location: parsePath(match[2]),
      raw: match[0],
    }),
    examples: ["show todos in Projects", "find notes in Work", "show files in Home"],
  },

  // Show by tag: "show notes tagged work"
  {
    pattern: /^(?:show|find)\s+(note|todo|file|folder)s?\s+tagged\s+(.+)$/i,
    parse: (match) => ({
      action: "show",
      type: (match[1].toLowerCase() === "folder" ? "folder" : "file") as NodeType,
      tags: match[2].split(/,\s*/).map((t) => t.trim()),
      raw: match[0],
    }),
    examples: ["show notes tagged work", "find todos tagged urgent", "show files tagged important"],
  },
];
