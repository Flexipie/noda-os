import { createNode } from "@/lib/db";
import { ModuleService } from "@/lib/modules/service";
import type { Node } from "@/lib/types";

/**
 * Seed initial data for new users with module-based structure
 */
export async function seedInitialData() {
  try {
    // Check if data already exists
    const { db } = await import("@/lib/db");
    const existingNodes = await db.nodes.count();

    // Always initialize core modules (will skip existing ones)
    await ModuleService.initializeCoreModules();

    if (existingNodes > 0) {
      console.log("Data already exists, skipping seed");
      return;
    }

    console.log("Seeding initial data with module structure...");

    // Create welcome note (pinned)
    const welcomeNote = await createNode({
      type: "file",
      title: "🌟 Welcome to Your Personal OS",
      content: JSON.stringify({
        type: "doc",
        content: [
          { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Welcome to Noda OS!" }] },
          { type: "paragraph", content: [{ type: "text", text: "Your calm, modular, local-first personal operating system is ready." }] },
          { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "🚀 Your Workspace Modules" }] },
          { type: "paragraph", content: [
            { type: "text", text: "📅 Today", marks: [{ type: "bold" }] },
            { type: "text", text: " - Daily dashboard with tasks and reflections" }
          ]},
          { type: "paragraph", content: [
            { type: "text", text: "🏗 Projects", marks: [{ type: "bold" }] },
            { type: "text", text: " - All your ongoing goals and work items" }
          ]},
          { type: "paragraph", content: [
            { type: "text", text: "🧠 Knowledge", marks: [{ type: "bold" }] },
            { type: "text", text: " - Long-term learning vault" }
          ]},
          { type: "paragraph", content: [
            { type: "text", text: "💪 Health", marks: [{ type: "bold" }] },
            { type: "text", text: " - Track workouts, meals, and wellness" }
          ]},
          { type: "paragraph", content: [
            { type: "text", text: "📚 Reading", marks: [{ type: "bold" }] },
            { type: "text", text: " - Book summaries and saved links" }
          ]},
          { type: "paragraph", content: [
            { type: "text", text: "💼 Work", marks: [{ type: "bold" }] },
            { type: "text", text: " - Professional notes and meeting notes" }
          ]},
          { type: "paragraph", content: [
            { type: "text", text: "⚡ Inbox", marks: [{ type: "bold" }] },
            { type: "text", text: " - Quick capture landing place" }
          ]},
          { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "⚡ Quick Start" }] },
          { type: "bulletList", content: [
            { type: "listItem", content: [{ type: "paragraph", content: [
              { type: "text", text: "⌘H", marks: [{ type: "bold" }] },
              { type: "text", text: " - Quick capture (jot down ideas instantly)" }
            ]}]},
            { type: "listItem", content: [{ type: "paragraph", content: [
              { type: "text", text: "⌘K", marks: [{ type: "bold" }] },
              { type: "text", text: " - Command palette (find anything, run commands)" }
            ]}]},
            { type: "listItem", content: [{ type: "paragraph", content: [
              { type: "text", text: "⌘N", marks: [{ type: "bold" }] },
              { type: "text", text: " - New note" }
            ]}]},
            { type: "listItem", content: [{ type: "paragraph", content: [
              { type: "text", text: "⌘T", marks: [{ type: "bold" }] },
              { type: "text", text: " - New todo" }
            ]}]},
            { type: "listItem", content: [{ type: "paragraph", content: [
              { type: "text", text: "⌘F", marks: [{ type: "bold" }] },
              { type: "text", text: " - New folder" }
            ]}]}
          ]},
          { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "💡 Philosophy" }] },
          { type: "paragraph", content: [{ type: "text", text: "Everything captures instantly, organizes automatically, tracks progress, and helps you reflect — all without friction or clutter." }] },
          { type: "paragraph", content: [
            { type: "text", text: "Speed", marks: [{ type: "bold" }] },
            { type: "text", text: " • " },
            { type: "text", text: "Simplicity", marks: [{ type: "bold" }] },
            { type: "text", text: " • " },
            { type: "text", text: "Persistence", marks: [{ type: "bold" }] },
            { type: "text", text: " • " },
            { type: "text", text: "Context", marks: [{ type: "bold" }] },
            { type: "text", text: " • " },
            { type: "text", text: "Beauty & Calm", marks: [{ type: "bold" }] }
          ]},
          { type: "paragraph", content: [{ type: "text", text: "Enjoy your personal OS! 🎉" }] }
        ]
      }),
      parentId: null,
      isPinned: true,
      tags: ["welcome", "getting-started"]
    });

    // Create a getting started todo in Today module
    const todayFolder = await ModuleService.getModuleFolder("today");
    if (todayFolder) {
      const gettingStartedTodo = await createNode({
        type: "file",
        title: "🎯 Getting Started with Your Personal OS",
        content: JSON.stringify({
          items: [
            {
              id: crypto.randomUUID(),
              text: "Try the quick capture shortcut (⌘H)",
              done: false,
            },
            {
              id: crypto.randomUUID(),
              text: "Explore your module folders",
              done: false,
            },
            {
              id: crypto.randomUUID(),
              text: "Create your first project in 🏗 Projects",
              done: false,
            },
            {
              id: crypto.randomUUID(),
              text: "Add a book to 📚 Reading",
              done: false,
            },
            {
              id: crypto.randomUUID(),
              text: "Set up your health goals in 💪 Health",
              done: false,
            },
          ],
        }),
        parentId: todayFolder.id,
        tags: ["getting-started", "today"]
      });
    }

    console.log("Module-based seed data created successfully!");
    return { welcomeNote };
  } catch (error) {
    console.error("Error seeding data:", error);
    throw error;
  }
}
