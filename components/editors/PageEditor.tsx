"use client";

import { useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { Node } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useDebounce } from "@/hooks/useDebounce";
import { getEditorExtensions } from "@/lib/editor/extensions";
import { migrateNodeContent } from "@/lib/migrations/todoToTiptap";
import { EditorToolbar } from "./EditorToolbar";

interface PageEditorProps {
  node: Node;
}

export function PageEditor({ node }: PageEditorProps) {
  const { updateNode } = useStore();
  // Migrate content on first load
  const [content, setContent] = useState(() => migrateNodeContent(node.content));
  const [migrated, setMigrated] = useState(false);

  const debouncedContent = useDebounce(content, 500);

  // Save migrated content immediately on first load
  useEffect(() => {
    if (!migrated && content !== node.content) {
      updateNode(node.id, { content });
      setMigrated(true);
    }
  }, [migrated, content, node.content, node.id, updateNode]);

  // Auto-save on changes
  useEffect(() => {
    if (migrated && debouncedContent !== (node.content || "")) {
      updateNode(node.id, { content: debouncedContent });
    }
  }, [debouncedContent, node.id, node.content, updateNode, migrated]);

  const editor = useEditor({
    extensions: getEditorExtensions("Type '/' for commands..."),
    content: (() => {
      try {
        return JSON.parse(content);
      } catch {
        return { type: "doc", content: [{ type: "paragraph" }] };
      }
    })(),
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "prose prose-sm dark:prose-invert max-w-none focus:outline-none min-h-[400px] page-editor",
      },
    },
    onUpdate: ({ editor }) => {
      // Get JSON content for storage
      const json = editor.getJSON();
      setContent(JSON.stringify(json));
    },
  });

  // Update editor content when node content changes (e.g., from sync)
  useEffect(() => {
    if (editor && node.content && node.content !== content) {
      try {
        const json = JSON.parse(node.content);
        editor.commands.setContent(json);
        setContent(node.content);
      } catch (e) {
        // If content is not JSON (legacy HTML), set as HTML
        editor.commands.setContent(node.content);
      }
    }
  }, [node.content, editor]);

  return (
    <div className="flex flex-col -mx-4 -mt-4">
      {/* Sticky Formatting Toolbar */}
      <EditorToolbar editor={editor} />

      {/* Tiptap Editor with all block types */}
      <div className="min-h-[400px] mt-4">
        <EditorContent editor={editor} className="px-4" />
      </div>

      {/* Auto-save indicator */}
      <div className="text-xs text-muted-foreground px-4 pb-4">
        Last updated: {new Date(node.updatedAt).toLocaleString()}
      </div>
    </div>
  );
}
