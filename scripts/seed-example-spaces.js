import { randomUUID } from "node:crypto"
import { createPool } from "../src/lib/db.js"
import { extractContentText } from "../src/lib/content-extractor.js"

const spaces = [
  {
    name: "Dokumentasi API", slug: "dokumentasi-api", icon: "🔌",
    description: "Ruang contoh untuk panduan integrasi, kontrak endpoint, autentikasi, dan penanganan error API.",
    sections: [
      ["Tentang ruang ini", "Gunakan ruang ini untuk mengelompokkan dokumentasi API. Konten awal ini hanya contoh, bukan kontrak layanan yang sedang berjalan."],
      ["Isi yang disarankan", "Panduan awal integrasi, autentikasi, daftar endpoint, contoh request dan response, pagination, serta kode kesalahan."],
      ["Mulai menulis", "Buka ruang sebagai editor atau admin, lalu buat halaman dengan template Dokumentasi API. Gunakan blok API Endpoint untuk menampilkan method, path, request, dan response."],
    ],
  },
  {
    name: "Arsitektur Sistem", slug: "arsitektur-sistem", icon: "🏗️",
    description: "Ruang contoh untuk gambaran sistem, model data, komponen, dan alur integrasi.",
    sections: [
      ["Tentang ruang ini", "Ruang contoh ini menampung penjelasan struktur sistem dan hubungan antarkomponen. Sesuaikan isinya dengan sistem yang benar-benar digunakan tim."],
      ["Isi yang disarankan", "Gambaran arsitektur, tanggung jawab komponen, skema database, alur data, dependensi, dan keputusan teknis."],
      ["Mulai menulis", "Gunakan template Arsitektur sistem. Tambahkan diagram Mermaid untuk menjelaskan relasi komponen dan gunakan heading H2 atau H3 agar dokumen memiliki daftar isi."],
    ],
  },
  {
    name: "SOP Operasional", slug: "sop-operasional", icon: "📋",
    description: "Ruang contoh untuk prosedur kerja, onboarding, publikasi, dan pemulihan dokumentasi.",
    sections: [
      ["Tentang ruang ini", "Gunakan ruang contoh ini untuk menyimpan prosedur kerja yang mudah diikuti. Halaman awal ini merupakan contoh penulisan, bukan SOP operasional resmi."],
      ["Isi yang disarankan", "Onboarding editor, pemeriksaan sebelum publikasi, pemulihan revisi, serta prosedur operasional lain yang sudah disepakati tim."],
      ["Mulai menulis", "Pilih template SOP, lalu isi tujuan, prasyarat, langkah-langkah, dan verifikasi hasil. Gunakan Callout untuk menonjolkan catatan atau perhatian khusus."],
    ],
  },
]

const [authorId] = process.argv.slice(2)
if (!authorId) throw new Error("Gunakan: node --env-file=.env.local scripts/seed-example-spaces.js <id-admin>")

function block(type, text, props = {}) {
  return { id: randomUUID(), type, props, content: [{ type: "text", text, styles: {} }], children: [] }
}

const pool = createPool()
const client = await pool.connect()
try {
  await client.query("BEGIN")
  const { rows: [author] } = await client.query(
    "SELECT id FROM users WHERE id = $1 AND role = 'admin' AND deactivated_at IS NULL", [authorId],
  )
  if (!author) throw new Error("Admin aktif tidak ditemukan.")
  await client.query("LOCK TABLE spaces IN SHARE ROW EXCLUSIVE MODE")
  let created = 0
  for (const space of spaces) {
    const { rows: [added] } = await client.query(
      `INSERT INTO spaces (name, slug, icon, description, order_index)
       VALUES ($1, $2, $3, $4, (SELECT COALESCE(MAX(order_index) + 1, 0) FROM spaces))
       ON CONFLICT (slug) DO NOTHING RETURNING id`,
      [space.name, space.slug, space.icon, space.description],
    )
    if (!added) continue
    const title = "[Contoh] Pengantar " + space.name
    const blocks = [
      block("callout", "Halaman pengantar contoh untuk demonstrasi ruang dokumentasi. Sesuaikan sebelum dijadikan dokumentasi resmi.", { variant: "info", title: "Dokumen contoh" }),
      ...space.sections.flatMap(([heading, text]) => [block("heading", heading, { level: 2 }), block("paragraph", text)]),
    ]
    const { rows: [page] } = await client.query(
      `INSERT INTO pages (space_id, title, slug, content_json, content_text, status, order_index, updated_by)
       VALUES ($1, $2, 'contoh-pengantar', $3, $4, 'published', 0, $5) RETURNING id`,
      [added.id, title, JSON.stringify(blocks), extractContentText(blocks), author.id],
    )
    await client.query(
      "INSERT INTO page_revisions (page_id, title, content_json, saved_by) VALUES ($1, $2, $3, $4)",
      [page.id, title, JSON.stringify(blocks), author.id],
    )
    created++
    console.log(space.name + ": ruang dan halaman pengantar ditambahkan.")
  }
  await client.query("COMMIT")
  console.log(`${created} ruang contoh dibuat; ruang yang sudah ada dilewati.`)
} catch (error) {
  await client.query("ROLLBACK")
  throw error
} finally {
  client.release()
  await pool.end()
}
