# 02 — Skema Database, Alur Persistence & Auth Guard (kitabsakti)

## 1. Skema Tabel Database Relasional
- **`users`**: `id`, `name`, `email` (unique), `password_hash`, `role` (`"admin" | "editor"`), `created_at`
- **`spaces`**: `id`, `name`, `slug` (unique), `icon`, `description`, `order_index`, `created_at`
- **`pages`**: `id`, `space_id` (FK), `parent_id` (FK nullable), `title`, `slug` (unique per space), `content_json` (JSON/JSONB), `content_text` (Text), `status` (`"draft" | "published"`), `order_index`, `updated_by` (FK), `created_at`, `updated_at`
- **`page_revisions`**: `id`, `page_id` (FK), `title`, `content_json` (JSON/JSONB), `saved_by` (FK), `created_at`

## 2. Alur Persistence & Keamanan
- **Debounced Auto-Save:** Simpan perubahan ke `pages` setelah berhenti mengetik ~1200ms (`PATCH /api/pages/[pageId]`).
- **Revision History:** Buat snapshot di `page_revisions` secara berkala (jeda 10-15 menit) atau saat publish/restore agar tabel tidak membengkak.
- **Server-Side Guard:** Filter `status = "published"` wajib dijalankan di server untuk guest; kembalikan `404` jika guest mengakses URL `draft`. Draft parent tidak boleh mengekspos child yang orphan ke publik.
