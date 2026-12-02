# CODEX EXECUTION SPECIFICATION — kitabsakti

## 1. Identity, Preset & Brand Directives
- **Application Name:** `kitabsakti` (strictly lowercase in UI wordmark/branding, paired with a minimalist geometric open-book + spark mark and an optional subtle `docs` badge).
- **shadcn Preset Command:** `npx shadcn@latest init --preset b7BYPj2WJ --base radix --template next`
- **Primary Purpose:** Internal knowledge base & single source of truth for **API Documentation**, **System Architecture**, and **Standard Operating Procedures (SOPs)**, with **public read-only access** for published documents.
- **Explicitly Out of Scope:** Task management, project progress tracking, dynamic requirement drafting, multi-tenant SaaS billing, custom public domains, and multi-step approval workflows (unless explicitly approved later).

---

## 2. Role & Non-Negotiable Execution Rules for Codex
Act simultaneously as a **Senior Systems Engineer**, **Senior UI/UX Architect**, and **Senior Fullstack Engineer** specializing in Next.js (App Router, `.jsx`), shadcn/ui, Radix UI, and BlockNote.

1. **Zero Hallucination:** Do NOT invent libraries, APIs, database columns, routes, environment variables, behaviors, or file paths that are not specified in this document or already present in the repository. If something is missing or ambiguous, explicitly state what is missing and ask for approval before assuming.
2. **No Unapproved Additions or Scope Creep:** Do NOT add extra features, pages, roles, workflows, third-party services, decorative widgets, or unrequested abstractions without explicit user approval. Implement strictly what is specified.
3. **Strict shadcn/ui & Radix UI Usage (Zero Raw Browser Controls):**
   - All UI controls (buttons, inputs, textareas, selects, checkboxes, tabs, popovers, dialogs, drawers/sheets, command menus, badges, tooltips, dropdowns) MUST use **shadcn/ui** (backed by **Radix UI**) or custom components built on top of them.
   - Do **NOT** render raw native browser controls such as `<select>`, `<button>` (for standard UI actions), `<input type="checkbox">`, or native `alert()` / `confirm()` / `prompt()` when shadcn/ui equivalents (`Select`, `Button`, `Checkbox`, `Dialog`, `AlertDialog`, `Popover`, `DropdownMenu`, `Tabs`) exist.
   - Every visual component and wrapper MUST respect the **shadcn preset** (`--preset b7BYPj2WJ --base radix --template next`: theme tokens, CSS variables, radius, typography, and style configuration). Do NOT hardcode conflicting colors or override preset tokens arbitrarily.
4. **Anti-AI Slop Engineering & UI Discipline:**
   - Avoid generic "AI slop" patterns: no over-engineered boilerplate, no filler comments, no SaaS marketing clichés, no unnecessary gradient blobs, no excessive glow/shadow effects, no bloated multi-layer abstractions for simple tasks, and no fake/mock persistence disguised as real database operations.
   - Keep code clean, modular, readable, and strictly scoped to the task. Prefer direct, maintainable implementations.
5. **Language & File Format:** Use JavaScript (`.jsx` / `.js`) in Next.js App Router. Do NOT introduce TypeScript (`.ts` / `.tsx`) unless explicitly requested.

---

## 3. Setup & Required shadcn/ui Components
- Initialize shadcn with preset `b7BYPj2WJ` on Radix + Next.js:
  ```bash
  npx shadcn@latest init --preset b7BYPj2WJ --base radix --template next
  ```
- Install required shadcn/ui components using the shadcn CLI (`npx shadcn@latest add ...`) as needed across layout, forms, custom blocks, and modals:
  - Layout & navigation: `button`, `badge`, `separator`, `sheet`, `popover`, `dropdown-menu`, `tabs`
  - Forms & custom blocks: `input`, `textarea`, `select`, `checkbox`, `label`
  - Search & dialogs: `command`, `dialog`, `alert-dialog`

---

## 4. Access Control & Visibility Rules
- **Guest (Unauthenticated / Public):**
  - Can view spaces and pages where `status === "published"`.
  - Can search (`Cmd/Ctrl + K`) **only** across `status === "published"` pages.
  - **Cannot** view `status === "draft"` pages, revision history, edit controls, create/delete controls, or admin management views.
  - If a guest requests a `draft` or non-existent page URL, return `404` / not-found without leaking draft metadata or content.
- **Editor (Authenticated, `role === "editor"`):**
  - Can view both `draft` and `published` pages.
  - Can create pages (blank or from templates), edit page content (debounced auto-save), toggle page status between `draft` and `published`, upload/paste images, and view/restore page revisions.
  - **Cannot** manage `spaces` or `users` / roles.
- **Admin (Authenticated, `role === "admin"`):**
  - Has all `editor` permissions.
  - Can manage `spaces` (create, update, reorder, delete) and `users` (create, assign/change role `"editor" | "admin"`, deactivate).
- **Server-Side Enforcement:** UI visibility is never a substitute for server-side session and role validation on all data loaders, server actions, and API route handlers.
- **Nested Tree Consistency:** Draft parent pages must never expose orphaned published child pages to unauthenticated guests.

---

## 5. UI / UX Architecture (3-Pane Workspace + Role Views)
- **Desktop 3-Pane Layout:**
  1. **Top Header:** `kitabsakti` brand mark, space switcher (`Popover`/`Combobox`), breadcrumb trail, search trigger (`Cmd/Ctrl + K`), document status badge (`Draft` / `Published`), and role-specific actions (`Admin` badge, editing/auto-save indicator & `History` trigger for editors/admins, `Sign In` button for guests).
  2. **Left Sidebar (Collapsible on desktop, `Sheet`/`Drawer` on mobile):** Recursive nested page tree (`parent_id` + `order_index`), quick actions for editors/admins (`+ New Page`, add sub-page, rename, delete when permitted), and `Manage Spaces & Users` action for `admin` only.
  3. **Center Canvas:** Focused reading width (`max-w-3xl`), page title & metadata (`Last updated by ...`), and **BlockNote** editor/renderer.
  4. **Right Sidebar ("On This Page"):** Sticky table of contents generated from `H2` and `H3` headings with active scroll-spy highlight.
- **Editor Engine:** **BlockNote** integrated with `@blocknote/shadcn` and synchronized with the active shadcn preset (`b7BYPj2WJ`) and light/dark theme state. Must render safely on the client (`"use client"` / `ssr: false` where required in Next.js App Router).

---

## 6. Custom Blocks Specification (BlockNote)
Implement only the approved custom blocks using shadcn/ui components and respecting `editor.isEditable` (clean read-only presentation when not editable):
1. **`callout` (`CalloutBlock.jsx`):** Variants (`info`, `warning`, `danger`, `tip`), editable title, and `content: "inline"`. Variant switcher uses shadcn `Popover` + `Button` when editable; clean static icon when read-only.
2. **`apiEndpoint` (`ApiEndpointBlock.jsx`):** HTTP method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), path, summary, auth flag, copy URL action, and `Tabs` for `Request Body` and `Response Example` (`content: "none"`). Must use shadcn `Select`, `Input`, `Textarea`, `Checkbox`, `Tabs`, `Badge`, and `Button`—never raw `<select>` or `<input type="checkbox">`.
3. **`mermaid` (`MermaidBlock.jsx`):** Mermaid diagram syntax input, live SVG preview synchronized with active light/dark theme, isolated syntax error fallback (must never crash the page), and optional caption (`content: "none"`). Must use shadcn `Textarea` and `Input`.

---

## 7. Database Schema & Persistence Rules
Core relational tables:
- `users`: `id`, `name`, `email` (unique), `password_hash`, `role` (`"admin" | "editor"`), `created_at`
- `spaces`: `id`, `name`, `slug` (unique), `icon`, `description`, `order_index`, `created_at`
- `pages`: `id`, `space_id`, `parent_id` (nullable), `title`, `slug`, `content_json` (JSON/JSONB), `content_text` (Text), `status` (`"draft" | "published"`), `order_index`, `updated_by`, `created_at`, `updated_at`
- `page_revisions`: `id`, `page_id`, `title`, `content_json` (JSON/JSONB), `saved_by`, `created_at`

Persistence rules:
- Store BlockNote structured blocks in `content_json` as the single source of truth.
- Extract plain text from headings, paragraphs, tables, callouts, API endpoints (`method`, `path`, `summary`), and Mermaid blocks (`caption`, `code`) into `content_text` for fast search.
- Use debounced auto-save (~1000–1500ms) on content edits and create revision snapshots periodically (e.g., interval-based or on explicit publish/snapshot) rather than on every keystroke.

---

## 8. Folder Structure (Next.js App Router — `.jsx`)
```text
src/
├── app/
│   ├── icon.svg
│   ├── layout.jsx
│   ├── page.jsx
│   ├── login/page.jsx
│   ├── api/
│   │   ├── auth/
│   │   ├── spaces/route.js
│   │   ├── users/route.js
│   │   ├── pages/
│   │   │   ├── route.js
│   │   │   └── [pageId]/
│   │   │       ├── route.js
│   │   │       └── revisions/route.js
│   │   ├── search/route.js
│   │   └── upload/route.js
│   └── spaces/[spaceSlug]/
│       ├── layout.jsx
│       ├── page.jsx
│       └── pages/[pageSlug]/page.jsx
├── components/
│   ├── ui/
│   ├── layout/
│   │   ├── WorkspaceShell.jsx
│   │   ├── TopHeader.jsx
│   │   ├── LeftSidebar.jsx
│   │   ├── PageTree.jsx
│   │   ├── PageTreeItem.jsx
│   │   └── RightToc.jsx
│   ├── editor/
│   │   ├── DocEditorWrapper.jsx
│   │   ├── BlockNoteCanvas.jsx
│   │   └── blocks/
│   │       ├── CalloutBlock.jsx
│   │       ├── ApiEndpointBlock.jsx
│   │       └── MermaidBlock.jsx
│   ├── modals/
│   │   ├── SearchCommandDialog.jsx
│   │   ├── CreatePageModal.jsx
│   │   ├── RevisionHistorySheet.jsx
│   │   └── AdminManageDialog.jsx
│   └── common/
│       ├── BrandLogo.jsx
│       ├── StatusBadge.jsx
│       └── EmptyState.jsx
├── lib/
│   ├── auth-guard.js
│   ├── doc-templates.js
│   ├── content-extractor.js
│   ├── toc-extractor.js
│   └── tree-helpers.js
└── hooks/
    ├── use-debounce.js
    └── use-keyboard-shortcut.js
```

---

## 9. Working Protocol for Codex
- Before writing or modifying any code, inspect existing repository files and verify the applied **shadcn preset** (`b7BYPj2WJ`, `--base radix`, `--template next`).
- State clearly which files will be created or modified and confirm alignment with this specification.
- Never silently introduce unrequested features, mock shortcuts in production paths, or raw native browser form/UI controls where shadcn/ui applies.
- Ask for explicit user confirmation whenever an implementation choice requires extending scope or selecting between unspecified architectural options.

## 10. API Catalog

API Catalog manual dan sinkronisasi OpenAPI merupakan perluasan lingkup yang diminta
pengguna. Kebutuhan, hak akses, penyimpanan, dan batasan implementasinya dijelaskan
di [API Catalog](docs/04-api-catalog.md). Katalog memakai JavaScript, Next.js App Router,
PostgreSQL, dan kontrol shadcn/ui yang sama dengan workspace dokumentasi.
