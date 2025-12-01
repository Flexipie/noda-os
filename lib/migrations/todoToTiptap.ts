/**
 * Migration utility to convert old todo JSON format to Tiptap TaskList format
 */

interface OldTodoItem {
  id: string;
  text: string;
  done: boolean;
  completed?: boolean; // Alternative field name
}

interface OldTodoContent {
  items: OldTodoItem[];
}

/**
 * Check if content is old todo JSON format
 */
export function isOldTodoFormat(content: string): boolean {
  try {
    const parsed = JSON.parse(content);
    return (
      parsed &&
      typeof parsed === "object" &&
      Array.isArray(parsed.items) &&
      parsed.items.length > 0 &&
      parsed.items[0].hasOwnProperty("text")
    );
  } catch {
    return false;
  }
}

/**
 * Convert old todo JSON to Tiptap TaskList JSON
 */
export function convertTodoToTiptap(content: string): string {
  try {
    const oldTodo: OldTodoContent = JSON.parse(content);

    // Build Tiptap task list structure
    const taskItems = oldTodo.items.map((item) => ({
      type: "taskItem",
      attrs: {
        checked: item.done || item.completed || false,
      },
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: item.text,
            },
          ],
        },
      ],
    }));

    const tiptapDoc = {
      type: "doc",
      content: [
        {
          type: "taskList",
          content: taskItems,
        },
      ],
    };

    return JSON.stringify(tiptapDoc);
  } catch (error) {
    console.error("Error converting todo to Tiptap format:", error);
    // Return empty doc if conversion fails
    return JSON.stringify({
      type: "doc",
      content: [{ type: "paragraph" }],
    });
  }
}

/**
 * Migrate node content if needed
 */
export function migrateNodeContent(content: string | undefined): string {
  if (!content) {
    // Empty content - return empty Tiptap doc
    return JSON.stringify({
      type: "doc",
      content: [{ type: "paragraph" }],
    });
  }

  // Check if it's old todo format
  if (isOldTodoFormat(content)) {
    console.log("[Migration] Converting old todo format to Tiptap");
    return convertTodoToTiptap(content);
  }

  // Check if it's already Tiptap JSON
  try {
    const parsed = JSON.parse(content);
    if (parsed && parsed.type === "doc") {
      // Already Tiptap format
      return content;
    }
  } catch {
    // Not JSON - assume it's HTML from old note editor
    // Wrap in Tiptap doc structure
    return JSON.stringify({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: content,
            },
          ],
        },
      ],
    });
  }

  return content;
}
