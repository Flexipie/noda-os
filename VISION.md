# Noda OS - Your Personal Operating System

## Core Philosophy

**Goal**: A unified space that captures ideas instantly, organizes automatically, tracks actions and progress, and helps you reflect — all without friction or clutter.

### Guiding Principles
- **Speed** – keyboard first, one-key commands, instant search
- **Simplicity** – start with you as the only user; hide complexity  
- **Persistence** – every thought, file, and task is retrievable
- **Context** – nothing lives in isolation; notes link to projects, projects link to routines
- **Beauty & Calm** – feel like using a minimalist OS, not a noisy productivity app

## Foundational Pillars

### 🗂 Capture — Never Lose an Idea
- Quick-capture shortcut (⌘ ⇧ N) anywhere → opens mini overlay to add note/todo/voice
- Chrome extension: save highlights or screenshots → auto-create note with source link
- Voice-to-note (speech → text + audio file)
- Smart inbox `/Inbox` that auto-tags notes based on content

### ✏️ Organize — Everything Lives Somewhere
- Folder tree: `/Projects`, `/Life`, `/Journal`, `/Archive`
- Tags (#work, #health, #reading) and Smart Folders for dynamic views
- Auto-tag suggestions & entropy detector (keep folders tidy)
- Bidirectional links for connected ideas

### ✅ Execute — Do What Matters
- Unified "Today" view with tasks and time-boxed focus sessions
- Executable checklists (each item can run `/move`, `/tag`, etc.)
- Zen Mode → hides UI, starts ambient focus timer
- Carry-forward system: unfinished tasks move automatically to next day

### 🔁 Reflect — See Growth, Not Clutter
- Daily Journal template auto-spawned every morning
- Weekly Merge: auto-summary of week's notes, tasks, reflections
- Flashback resurfacing ("Show me something from a year ago")
- Freshness Meter: visual freshness of each note/project

### ⚙️ Maintain — Calm, Stable, Yours
- Local-first storage (IndexedDB + Markdown exports)
- Cloud sync for backup (Supabase or Dropbox)
- Custom themes (light/dark/sepia) and personal accent color
- Rules automation (e.g., "if tag = #habit then add to /Habits")

## Modules (Workspaces)

Each module acts as an app within your OS, with templates and smart filters:

| Module | Purpose | Example Nodes |
|--------|---------|---------------|
| 🏗 **Projects** | All ongoing goals/work items | Noda OS build, Fitness plan, Writing habit |
| 📅 **Today** | Daily dashboard | todos, calendar integration, rituals |
| 💭 **Journal** | Reflections, gratitude, mood | Daily entry template with quick questions |
| 🧠 **Knowledge** | Long-term learning vault | notes, summaries, ideas linked by tags |
| 💪 **Health** | Track workouts, meals, habits | tasks + reflections linked to #health |
| 💼 **Work/Study** | Professional or academic notes | course folders, meeting notes |
| 📚 **Reading/Media** | Book summaries, saved links | one-click capture from web |
| ⚡ **Inbox** | Default landing for new inputs | processed later via tags/folders |

## Daily Flow Example

**Morning:**
- Open `/Today` → auto-generated from template
- Quick-capture voice or screenshot ideas while browsing
- Timebox 45 min "Build feature X"

**Mid-day:**
- Use Command Bar (⌘ K) → search or jump to anything
- Executable checklist updates tasks
- Zen Mode for deep work

**Evening:**
- Review `/Today`; incomplete items auto-carry forward
- Journal entry created automatically
- Weekly Merge builds reflection note on Sunday

## Visual Design

**Style**: Arc Browser × Craft — clean, warm, tactile
**Layout**: 3-pane → sidebar (tree) / main (content) / optional context panel
**Palette**: Muted cyan + off-white
**Typography**: Inter/Geist; large readable spacing
**Animations**: 150–200ms fades, slide for progress, calm transitions

## Implementation Roadmap

### Current (M1-M2 Foundation) ✅
- Basic node types (folder, note, todo)
- Local IndexedDB storage
- Rich text editor with Tiptap
- Folder tree navigation
- Tags and pinning
- Auto-save functionality

### Immediate Next (M3-Enhanced)
- **Command Palette** (⌘ K) with smart search
- **Quick Capture** overlay (⌘ ⇧ N)
- **Today View** module with unified dashboard
- **Executable checklists** with slash commands
- Enhanced keyboard shortcuts

### Core Pillars (M4-M5)
- **Smart Inbox** with auto-tagging
- **Voice capture** with transcription
- **Bidirectional linking** between nodes
- **Template system** for modules
- **Zen Mode** for focused work
- Cloud sync with Supabase

### Advanced Features (M6+)
- **Chrome extension** for web capture
- **Daily/Weekly templates** with auto-creation
- **Freshness metrics** and flashback system
- **Rules automation** engine
- **Custom themes** and personalization

## Long-Term Vision

When complete, you'll have:
- A single app covering notes, tasks, planning, journaling, and reflection
- Your own "life OS" customized around your habits, not templates
- Expandable modules (Health, Finance, Projects, Ideas) when needed
- Fully local-first, offline-friendly, and emotionally pleasant to use