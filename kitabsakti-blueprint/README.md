# kitabsakti — Project Blueprint & Codex Spec

Paket dokumen dan aset hasil brainstorm untuk aplikasi dokumentasi internal & publik **`kitabsakti`**.

## Isi Paket (12 File)
1. `CODEX_SPEC.md` — Spesifikasi utama untuk Codex.
2. `docs/01-architecture-and-ui.md` — Detail 3-pane workspace, role views (Admin, Editor, Public), dan struktur folder Next.js (`.jsx`).
3. `docs/02-database-and-auth.md` — Skema tabel database, alur debounced auto-save, revision history, dan matriks hak akses.
4. `docs/03-custom-blocks-guide.md` — Panduan teknis custom blocks BlockNote (`Callout`, `ApiEndpoint`, `Mermaid`).
5. `assets/icons/icon.svg`, `kitabsakti-dark.svg`, `kitabsakti-light.svg` — Logo & favicon SVG.
6. `blueprints/auth-guard.js` — Helper validasi session & role di server.
7. `blueprints/blocks/CalloutBlock.jsx`, `ApiEndpointBlock.jsx`, `MermaidBlock.jsx` — Blueprint komponen custom block dengan shadcn/ui.
