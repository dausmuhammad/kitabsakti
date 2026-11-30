# 01 — Arsitektur UI/UX, Role Views & Struktur Folder (kitabsakti)

## 1. Identitas & Branding
- **Nama Aplikasi:** `kitabsakti` (huruf kecil semua pada wordmark header).
- **Komposisi Header Brand:** Ikon geometri buku terbuka + spark (`BrandLogo.jsx`) + teks `kitabsakti` (`font-semibold tracking-tight lowercase`) + badge opsional `docs`.
- **UI Preset:** `npx shadcn@latest init --preset b7BYPj2WJ --base radix --template next`
- **Aturan Komponen UI:** Seluruh elemen form dan kontrol UI wajib memakai **shadcn/ui** berbasis **Radix UI**.

## 2. Mode Akses (3-Pane Workspace)
1. **Admin (`role === "admin"`):** Badge `Admin` di top header, menu **Manage Spaces & Users** di sidebar kiri, akses penuh ke dokumen `draft` & `published`, edit, auto-save, riwayat revisi, publish/unpublish, dan hapus.
2. **Editor (`role === "editor"`):** Indikator status editing & auto-save (`Editing` / `Saved`), tombol `History`, tombol `+ New Page`, block handle & slash command (`/`), serta publish/unpublish. Tanpa menu manajemen Spaces & Users.
3. **Public / Guest (Tanpa Login):** Header bersih (`kitabsakti`, space switcher, search `Cmd/Ctrl + K`, tombol `Sign In`). Sidebar kiri hanya menampilkan halaman `published`. Canvas 100% read-only tanpa kontrol edit.
