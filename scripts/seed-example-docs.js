import { randomUUID } from "node:crypto"
import { createPool } from "../src/lib/db.js"
import { extractContentText } from "../src/lib/content-extractor.js"

function block(type, content, props = {}) {
  return {
    id: randomUUID(), type, props,
    ...(content === undefined ? {} : { content: [{ type: "text", text: content, styles: {} }] }),
    children: [],
  }
}
const paragraph = text => block("paragraph", text)
const heading = (text, level = 2) => block("heading", text, { level })
const bullet = text => block("bulletListItem", text)
const step = text => block("numberedListItem", text)
const endpoint = props => block("apiEndpoint", undefined, {
  method: "GET", path: "", summary: "", requiresAuth: true,
  requestHeaders: "", requestBody: "", responseBody: "", ...props,
})
const diagram = (code, caption) => block("mermaid", undefined, { code, caption })

const examples = [
  {
    slug: "contoh-api-pengenalan", title: "[Contoh] Pengenalan API",
    blocks: [
      heading("Ringkasan"),
      paragraph("Dokumen ini memperkenalkan API fiktif untuk katalog dokumentasi. Seluruh URL, payload, dan respons di bagian API adalah ilustrasi; endpoint tersebut tidak disediakan oleh kitabsakti."),
      heading("Konvensi request"),
      bullet("Gunakan HTTPS dan header Accept: application/json pada layanan yang nantinya diimplementasikan."),
      bullet("Kirim payload JSON menggunakan Content-Type: application/json."),
      bullet("Contoh ID menggunakan doc-contoh-001 dan tidak merujuk data pengguna."),
      heading("Contoh endpoint"),
      endpoint({ path: "/contoh/v1/dokumen", summary: "Ilustrasi daftar dokumen", requiresAuth: false, responseBody: JSON.stringify({ data: [{ id: "doc-contoh-001", title: "Panduan awal" }] }, null, 2) }),
      heading("Langkah berikutnya", 3),
      paragraph("Baca contoh autentikasi, daftar dokumen, dan penanganan error untuk melihat variasi penyajian dokumentasi API."),
    ],
  },
  {
    slug: "contoh-api-autentikasi", title: "[Contoh] Autentikasi API",
    blocks: [
      heading("Ringkasan"),
      paragraph("Contoh kontrak ini memakai token Bearer fiktif. Autentikasi kitabsakti sendiri menggunakan session cookie; dokumen ini bukan panduan integrasi autentikasi aplikasi."),
      heading("Header otorisasi"),
      block("codeBlock", "Authorization: Bearer TOKEN_CONTOH_BUKAN_KREDENSIAL", { language: "plaintext" }),
      heading("Request dan response"),
      endpoint({ path: "/contoh/v1/profil", summary: "Ilustrasi membaca profil dengan token", requestHeaders: "Authorization: Bearer TOKEN_CONTOH_BUKAN_KREDENSIAL", responseBody: JSON.stringify({ data: { id: "pengguna-contoh", name: "Pengguna Demo" } }, null, 2) }),
      heading("Validasi"),
      bullet("Token yang tidak ada menghasilkan 401 pada kontrak ilustrasi ini."),
      bullet("Token valid tanpa izin yang sesuai menghasilkan 403 pada kontrak ilustrasi ini."),
      block("callout", "Jangan memasukkan token asli, kata sandi, atau rahasia layanan ke dalam dokumen contoh.", { variant: "warning", title: "Gunakan kredensial dummy" }),
    ],
  },
  {
    slug: "contoh-api-daftar-dokumen", title: "[Contoh] Endpoint Daftar Dokumen",
    blocks: [
      heading("Ringkasan"),
      paragraph("Ilustrasi endpoint untuk membaca katalog dokumen dengan pagination. Parameter dan response di bawah merupakan rancangan contoh, bukan perilaku endpoint kitabsakti."),
      heading("Parameter query"),
      bullet("page: nomor halaman; contoh nilai 1."),
      bullet("limit: jumlah item yang diminta; contoh nilai 10."),
      bullet("q: kata pencarian opsional; contoh nilai panduan."),
      heading("Contoh request"),
      endpoint({ path: "/contoh/v1/dokumen?page=1&limit=10&q=panduan", summary: "Daftar dokumen dengan pagination fiktif", requiresAuth: false, responseBody: JSON.stringify({ data: [{ id: "doc-contoh-001", title: "Panduan awal" }], pagination: { page: 1, limit: 10, total: 1 } }, null, 2) }),
      heading("Hasil kosong", 3),
      paragraph("Pada kontrak contoh ini, pencarian tanpa hasil mengembalikan data berupa array kosong. Tampilan klien dapat menunjukkan pesan tidak ada dokumen yang cocok."),
    ],
  },
  {
    slug: "contoh-api-penanganan-error", title: "[Contoh] Penanganan Error API",
    blocks: [
      heading("Tujuan"),
      paragraph("Memberikan contoh format error konsisten untuk layanan fiktif. Kode error dan request ID di bawah tidak berasal dari layanan yang sedang berjalan."),
      heading("Format response"),
      block("codeBlock", JSON.stringify({ error: { code: "VALIDATION_ERROR", message: "Judul wajib diisi.", requestId: "req-contoh-001" } }, null, 2), { language: "json" }),
      heading("Pemetaan status"),
      bullet("400: format atau nilai input tidak memenuhi kontrak contoh."),
      bullet("401: autentikasi diperlukan."),
      bullet("403: pengguna tidak memiliki izin."),
      bullet("404: sumber daya tidak tersedia untuk pengguna."),
      bullet("409: perubahan berbenturan dengan versi terbaru."),
      heading("Alur penanganan", 3),
      step("Catat status HTTP dan request ID fiktif saat mencoba integrasi contoh."),
      step("Tampilkan pesan yang dapat ditindaklanjuti kepada pengguna."),
      step("Perbaiki input atau muat ulang data sebelum mencoba kembali."),
    ],
  },
  {
    slug: "contoh-arsitektur-workspace", title: "[Contoh] Gambaran Arsitektur Workspace",
    blocks: [
      heading("Ringkasan"),
      paragraph("Contoh dokumentasi arsitektur yang mengambil konteks dari struktur kitabsakti: Next.js App Router, komponen workspace, BlockNote, dan PostgreSQL."),
      heading("Komponen utama"),
      bullet("Header menyediakan pencarian, pemilih ruang, tema, dan akses akun."),
      bullet("Sidebar menampilkan halaman bertingkat yang dikelompokkan per ruang."),
      bullet("Canvas menampilkan dokumen atau editor sesuai sesi pengguna."),
      bullet("Daftar isi pada halaman dokumen dibentuk dari heading H2 dan H3."),
      heading("Alur baca"),
      diagram("flowchart LR\n  A[Browser] --> B[Next.js]\n  B --> C[Validasi sesi]\n  C --> D[Query halaman terlihat]\n  D --> E[(PostgreSQL)]\n  E --> F[Render workspace]", "Alur konseptual pembacaan dokumen"),
      heading("Batas akses", 3),
      paragraph("Guest hanya menerima halaman published dengan leluhur yang juga published. Editor dan admin dapat mengakses draf sesuai validasi server."),
    ],
  },
  {
    slug: "contoh-arsitektur-model-data", title: "[Contoh] Model Data Dokumentasi",
    blocks: [
      heading("Ringkasan"),
      paragraph("Contoh penulisan model data berdasarkan tabel inti yang tersedia pada proyek. Diagram menunjukkan hubungan konseptual; gunakan db/schema.sql untuk constraint lengkap."),
      heading("Entitas inti"),
      bullet("users menyimpan profil, peran, dan hash kata sandi."),
      bullet("spaces mengelompokkan dokumentasi berdasarkan slug ruang."),
      bullet("pages menyimpan judul, status, parent_id, content_json, dan content_text."),
      bullet("page_revisions menyimpan snapshot judul dan blok dokumen."),
      heading("Relasi"),
      diagram('erDiagram\n  spaces ||--o{ pages : contains\n  users ||--o{ pages : updates\n  pages ||--o{ page_revisions : snapshots\n  users ||--o{ page_revisions : saves', "Relasi inti, disederhanakan untuk contoh"),
      heading("Aturan penyimpanan", 3),
      paragraph("Blok terstruktur disimpan pada content_json. Representasi teks diekstrak ke content_text agar judul dan isi dapat ditemukan lewat pencarian."),
    ],
  },
  {
    slug: "contoh-arsitektur-autosave", title: "[Contoh] Alur Autosave dan Revisi",
    blocks: [
      heading("Tujuan"),
      paragraph("Contoh dokumentasi alur penyuntingan: perubahan dikirim setelah jeda mengetik, sementara snapshot revisi dipisahkan dari setiap penekanan tombol."),
      heading("Urutan konseptual"),
      diagram("sequenceDiagram\n  participant U as Editor\n  participant C as Canvas\n  participant S as Server\n  participant D as Database\n  U->>C: Ubah blok\n  C->>C: Tunggu debounce\n  C->>S: PATCH halaman dan versi\n  S->>S: Validasi sesi dan versi\n  S->>D: Simpan blok dan teks\n  D-->>S: Versi terbaru\n  S-->>C: Status tersimpan", "Alur penyimpanan yang disederhanakan"),
      heading("Konflik versi"),
      paragraph("Jika versi tidak lagi cocok, editor perlu memuat data terbaru sebelum melanjutkan. Hindari menimpa pekerjaan pengguna lain secara diam-diam."),
      heading("Riwayat", 3),
      paragraph("Snapshot menyimpan judul, content_json, penyimpan, dan waktu pembuatan. Riwayat dapat dipakai untuk meninjau atau memulihkan isi halaman."),
    ],
  },
  {
    slug: "contoh-sop-onboarding", title: "[Contoh] SOP Onboarding Editor",
    blocks: [
      heading("Tujuan"),
      paragraph("Contoh SOP agar editor baru dapat memahami ruang dokumentasi dan membuat halaman pertama. Sesuaikan penanggung jawab dan proses internal sebelum dipakai sebagai SOP resmi."),
      heading("Prasyarat"),
      bullet("Akun editor sudah dibuat oleh admin dan masih aktif."),
      bullet("Ruang tujuan sudah tersedia."),
      heading("Langkah-langkah"),
      step("Masuk menggunakan akun yang telah disediakan."),
      step("Buka ruang tujuan melalui navigasi workspace."),
      step("Buat halaman dari template yang sesuai: API, arsitektur, atau SOP."),
      step("Isi judul, ringkasan, dan heading yang menjelaskan isi dokumen."),
      step("Pastikan indikator penyimpanan selesai sebelum meninggalkan halaman."),
      heading("Verifikasi"),
      bullet("Halaman muncul di sidebar dan dapat dibuka kembali."),
      bullet("Isi halaman sesuai dengan perubahan terakhir."),
      block("callout", "Gunakan draf untuk materi yang belum siap dibaca publik.", { variant: "tip", title: "Mulai dari draf" }),
    ],
  },
  {
    slug: "contoh-sop-publikasi", title: "[Contoh] SOP Publikasi Dokumen",
    blocks: [
      heading("Tujuan"),
      paragraph("Contoh daftar pemeriksaan sebelum memublikasikan halaman. Dokumen ini tidak menambahkan alur approval atau peran baru pada aplikasi."),
      heading("Prasyarat"),
      bullet("Pengguna memiliki peran editor atau admin."),
      bullet("Isi dokumen selesai dan tidak memuat kredensial atau data pribadi yang tidak semestinya dipublikasikan."),
      heading("Langkah-langkah"),
      step("Periksa judul, heading, tautan, dan contoh kode."),
      step("Pastikan blok Callout, API Endpoint, dan Mermaid terbaca dengan baik."),
      step("Periksa status induk halaman; anak published di bawah induk draft tidak terlihat oleh publik."),
      step("Ubah status halaman menjadi published dan tunggu penyimpanan selesai."),
      step("Buka halaman tanpa sesi untuk memastikan hasil publik sesuai harapan."),
      heading("Verifikasi"),
      paragraph("Dokumen dapat ditemukan dari beranda dan pencarian publik, sementara kontrol edit serta riwayat tidak ditampilkan kepada guest."),
    ],
  },
  {
    slug: "contoh-sop-pemulihan-revisi", title: "[Contoh] SOP Pemulihan Revisi",
    blocks: [
      heading("Tujuan"),
      paragraph("Contoh prosedur mengembalikan isi dokumen dari riwayat revisi. Periksa kebutuhan tim dan isi revisi sebelum menjalankan pemulihan pada dokumen sebenarnya."),
      heading("Prasyarat"),
      bullet("Pengguna memiliki akses editor atau admin."),
      bullet("Halaman memiliki snapshot revisi yang dapat ditinjau."),
      heading("Langkah-langkah"),
      step("Buka halaman yang ingin dipulihkan."),
      step("Buka riwayat dan pilih snapshot berdasarkan waktu serta penyimpannya."),
      step("Tinjau judul dan konten untuk memastikan revisi yang dipilih benar."),
      step("Jalankan pemulihan melalui kontrol yang tersedia dan tunggu proses selesai."),
      step("Muat ulang halaman dan periksa hasilnya."),
      heading("Verifikasi"),
      bullet("Judul dan konten sesuai snapshot yang dipilih."),
      bullet("Navigasi, heading, dan blok khusus tetap dapat ditampilkan."),
      block("callout", "Koordinasikan pemulihan jika ada editor lain yang sedang mengubah halaman yang sama.", { variant: "warning", title: "Hindari perubahan bersamaan" }),
    ],
  },
]

const [spaceSlug, authorId] = process.argv.slice(2)
if (!spaceSlug || !authorId) {
  throw new Error("Gunakan: node --env-file=.env.local scripts/seed-example-docs.js <slug-ruang> <id-admin>")
}

const pool = createPool()
const client = await pool.connect()
try {
  await client.query("BEGIN")
  const { rows: [space] } = await client.query("SELECT id, name FROM spaces WHERE slug = $1 FOR UPDATE", [spaceSlug])
  const { rows: [author] } = await client.query("SELECT id FROM users WHERE id = $1 AND role = 'admin' AND deactivated_at IS NULL", [authorId])
  if (!space || !author) throw new Error("Ruang atau admin aktif tidak ditemukan.")
  const { rows: [{ next_order: nextOrder }] } = await client.query(
    "SELECT COALESCE(MAX(order_index), -1) + 1 AS next_order FROM pages WHERE space_id = $1 AND parent_id IS NULL", [space.id],
  )
  let inserted = 0
  for (const [index, example] of examples.entries()) {
    const blocks = [block("callout", "Dokumen contoh untuk demonstrasi tampilan dan editor. Bukan spesifikasi API atau SOP operasional resmi.", { variant: "info", title: "Dokumen contoh" }), ...example.blocks]
    const { rows: [page] } = await client.query(
      `INSERT INTO pages (space_id, title, slug, content_json, content_text, status, order_index, updated_by)
       VALUES ($1, $2, $3, $4, $5, 'published', $6, $7)
       ON CONFLICT (space_id, slug) DO NOTHING RETURNING id`,
      [space.id, example.title, example.slug, JSON.stringify(blocks), extractContentText(blocks), Number(nextOrder) + index, author.id],
    )
    if (!page) continue
    await client.query(
      "INSERT INTO page_revisions (page_id, title, content_json, saved_by) VALUES ($1, $2, $3, $4)",
      [page.id, example.title, JSON.stringify(blocks), author.id],
    )
    inserted++
    console.log(example.title)
  }
  await client.query("COMMIT")
  console.log(`${inserted} dokumen contoh ditambahkan ke ${space.name}; ${examples.length - inserted} dilewati karena slug sudah ada.`)
} catch (error) {
  await client.query("ROLLBACK")
  throw error
} finally {
  client.release()
  await pool.end()
}
