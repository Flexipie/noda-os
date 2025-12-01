/**
 * Tiptap editor extensions configuration
 * Block-based content editor with support for:
 * - Rich text (headings, bold, italic, lists)
 * - Task lists (checkboxes)
 * - Tables
 * - Code blocks with syntax highlighting
 * - Slash commands for block insertion
 */

import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { common, createLowlight } from "lowlight";
import { SlashExtension, getSuggestionConfig } from "./slash-extension";
import TextStyle from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";

// Create lowlight instance with common languages
const lowlight = createLowlight(common);

export const getEditorExtensions = (placeholder = "Start writing...") => [
  StarterKit.configure({
    heading: {
      levels: [1, 2, 3],
    },
    codeBlock: false, // Disabled in favor of CodeBlockLowlight
  }),
  Placeholder.configure({
    placeholder,
  }),
  TaskList,
  TaskItem.configure({
    nested: true,
  }),
  Table.configure({
    resizable: true,
  }),
  TableRow,
  TableCell,
  TableHeader,
  CodeBlockLowlight.configure({
    lowlight,
  }),
  SlashExtension.configure({
    suggestion: getSuggestionConfig(),
  }),
  TextStyle,
  Color,
  Highlight.configure({
    multicolor: true,
  }),
];
