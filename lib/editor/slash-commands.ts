/**
 * Slash command definitions for the Tiptap editor
 * Commands that appear when typing "/" in the editor
 */

import { Editor } from "@tiptap/react";

export interface SlashCommand {
  title: string;
  description: string;
  icon: string;
  command: (editor: Editor) => void;
  aliases?: string[];
}

export const slashCommands: SlashCommand[] = [
  // Headings
  {
    title: "Heading 1",
    description: "Large section heading",
    icon: "H1",
    command: (editor) => {
      editor.chain().focus().setHeading({ level: 1 }).run();
    },
    aliases: ["h1", "heading1"],
  },
  {
    title: "Heading 2",
    description: "Medium section heading",
    icon: "H2",
    command: (editor) => {
      editor.chain().focus().setHeading({ level: 2 }).run();
    },
    aliases: ["h2", "heading2"],
  },
  {
    title: "Heading 3",
    description: "Small section heading",
    icon: "H3",
    command: (editor) => {
      editor.chain().focus().setHeading({ level: 3 }).run();
    },
    aliases: ["h3", "heading3"],
  },

  // Task List
  {
    title: "Todo List",
    description: "Create a checklist",
    icon: "☑",
    command: (editor) => {
      editor.chain().focus().toggleTaskList().run();
    },
    aliases: ["todo", "task", "checklist", "check"],
  },

  // Table
  {
    title: "Table",
    description: "Insert a table",
    icon: "⊞",
    command: (editor) => {
      editor
        .chain()
        .focus()
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run();
    },
    aliases: ["table"],
  },

  // Code Block
  {
    title: "Code Block",
    description: "Insert a code block with syntax highlighting",
    icon: "</>",
    command: (editor) => {
      editor.chain().focus().setCodeBlock().run();
    },
    aliases: ["code", "codeblock"],
  },

  // Lists
  {
    title: "Bullet List",
    description: "Create a bulleted list",
    icon: "•",
    command: (editor) => {
      editor.chain().focus().toggleBulletList().run();
    },
    aliases: ["ul", "bullet", "list"],
  },
  {
    title: "Numbered List",
    description: "Create a numbered list",
    icon: "1.",
    command: (editor) => {
      editor.chain().focus().toggleOrderedList().run();
    },
    aliases: ["ol", "ordered", "numbered"],
  },

  // Text Formatting
  {
    title: "Quote",
    description: "Insert a quote block",
    icon: '"',
    command: (editor) => {
      editor.chain().focus().toggleBlockquote().run();
    },
    aliases: ["quote", "blockquote"],
  },
  {
    title: "Divider",
    description: "Insert a horizontal divider",
    icon: "—",
    command: (editor) => {
      editor.chain().focus().setHorizontalRule().run();
    },
    aliases: ["hr", "divider", "line"],
  },
];

/**
 * Filter commands based on search query
 */
export function filterCommands(query: string): SlashCommand[] {
  const lowerQuery = query.toLowerCase();

  if (!lowerQuery) {
    return slashCommands;
  }

  return slashCommands.filter((command) => {
    // Check title
    if (command.title.toLowerCase().includes(lowerQuery)) {
      return true;
    }

    // Check description
    if (command.description.toLowerCase().includes(lowerQuery)) {
      return true;
    }

    // Check aliases
    if (command.aliases) {
      return command.aliases.some((alias) =>
        alias.toLowerCase().includes(lowerQuery)
      );
    }

    return false;
  });
}
