# Noda OS

A calm, modular, local-first personal OS where **everything is a Node** (notes, todos, folders).

## M1-M2 Foundation (Current)

This is the **foundation build** (Milestones 1-2) with core functionality for creating and organizing nodes.

### Implemented Features

#### Core Data Model
- **Node Types**: folder, note, todo
- **Local Storage**: IndexedDB (Dexie) for offline-first persistence
- **State Management**: Zustand for reactive UI state
- **Type Safety**: Full TypeScript implementation

#### User Interface
- **Layout**: Responsive sidebar, top bar, and main content area
- **Sidebar**:
  - Pinned items section
  - Collapsible folder tree with infinite nesting
  - Archive link
  - Sidebar toggle
- **Editors**:
  - **Note Editor**: Rich text markdown editor with Tiptap
  - **Todo Editor**: Interactive checklist with add/remove/toggle items
  - Auto-save with 500ms debounce
- **Navigation**: Breadcrumb navigation showing folder hierarchy
- **Theme**: Light/dark mode toggle with system preference support

#### Organization Features
- **Tags**: Add and manage tags on any node
- **Pinning**: Quick access to important items
- **Folder Tree**: Nested folder organization with expand/collapse
- **Node Actions**: Archive, delete, move between folders

#### Technical Stack
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Components**: shadcn/ui
- **Rich Text**: Tiptap
- **Database**: Dexie (IndexedDB)
- **State**: Zustand
- **Icons**: Lucide React

### Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run development server**:
   ```bash
   npm run dev
   ```

3. **Open browser**:
   Navigate to [http://localhost:3000](http://localhost:3000)

4. **Explore**:
   - The app will automatically seed with sample data on first load
   - Try creating notes, todos, and folders
   - Pin items for quick access
   - Add tags to organize content
   - Toggle between light and dark mode

### Project Structure

```
/app                      # Next.js app directory
  /node/[id]/page.tsx     # Dynamic node detail page
  layout.tsx              # Root layout with theme provider
  page.tsx                # Home page

/components
  /editors                # Note and Todo editors
  /folders                # Folder tree component
  /layout                 # Sidebar, TopBar, MainPane
  /navigation             # Breadcrumbs
  /nodes                  # Node components (Icon, List, Header)
  /tags                   # Tag input component
  /theme                  # Theme provider and toggle
  /ui                     # shadcn/ui components

/lib
  /db                     # Dexie database setup and operations
  /store                  # Zustand state management
  seed.ts                 # Initial data seeding
  types.ts                # TypeScript type definitions
  utils.ts                # Utility functions

/hooks
  useDebounce.ts          # Debounce hook for auto-save
```

### Key Features Demonstrated

1. **Everything is a Node**: Unified data model for all content types
2. **Local-First**: All data stored in IndexedDB, works offline
3. **Auto-save**: Changes persist automatically with debouncing
4. **Type-Safe**: Full TypeScript coverage
5. **Component-Based**: Modular, reusable React components
6. **Accessible**: Keyboard navigation, semantic HTML
7. **Themeable**: Light/dark mode with CSS variables

### Not Yet Implemented (M3-M6)

The following features are planned for future milestones:

- **M3**: Command Palette (Cmd/Ctrl+K) for quick actions and search
- **M4**: Supabase sync and Clerk authentication
- **M5**: PWA support with offline capabilities and service workers
- **M6**:
  - Sorting preferences per folder
  - Templates system
  - Manual ordering with drag-and-drop
  - Enhanced keyboard shortcuts
  - Full accessibility audit

### Development Commands

```bash
# Development
npm run dev          # Start dev server

# Build
npm run build        # Production build
npm run start        # Start production server

# Linting
npm run lint         # Run ESLint
```

### Architecture Decisions

1. **Local-First**: Uses IndexedDB for immediate persistence, sync will be added in M4
2. **Single Node Type**: Polymorphic approach reduces complexity
3. **Zustand over Context**: Better performance for frequent updates
4. **Tiptap**: Extensible, well-maintained rich text editor
5. **shadcn/ui**: Copy-paste components for maximum flexibility
6. **Next.js 15**: Latest features including App Router

### Contributing

This is M1-M2 foundation. Next steps:
1. Implement Command Palette (M3)
2. Add authentication and sync (M4)
3. Build PWA features (M5)
4. Polish and templates (M6)

### License

MIT
