import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { BlockNoteEditor } from "@blocknote/core"
import { createPool } from "../src/lib/db.js"
import { templateBlocks } from "../src/lib/doc-templates.js"
import { extractContentText } from "../src/lib/content-extractor.js"

const modules = [
  {
    slug: "contoh-template-api-pengguna", name: "Pengelolaan Pengguna", repository: "demo-user-service", type: "REST API", broker: "-",
    description: "Layanan fiktif untuk pendaftaran dan pencarian pengguna. Semua endpoint dan payload dalam dokumen ini merupakan ilustrasi, bukan endpoint kitabsakti.",
    endpoints: [
      { name: "Registrasi Pengguna", address: "/contoh/v1/users", trigger: "Pengguna mengirim formulir pendaftaran", request: { name: "Pengguna Demo", email: "demo@example.com" }, response: { userId: "USR-DEMO-001", status: "ACTIVE" }, error: "EMAIL_ALREADY_EXISTS" },
      { name: "Pencarian Pengguna", address: "/contoh/v1/users/search", trigger: "Admin mencari akun pengguna", request: { keyword: "Demo", page: 1, limit: 10 }, response: { data: [{ userId: "USR-DEMO-001", name: "Pengguna Demo" }], total: 1 }, error: "INVALID_PAGINATION" },
    ],
  },
  {
    slug: "contoh-template-api-pesanan", name: "Pengelolaan Pesanan", repository: "demo-order-service", type: "REST API", broker: "-",
    description: "Contoh kontrak layanan pembuatan dan pembatalan pesanan. Harga, identitas, dan endpoint hanya dipakai untuk demonstrasi dokumentasi.",
    endpoints: [
      { name: "Buat Pesanan", address: "/contoh/v1/orders", trigger: "Pelanggan mengonfirmasi checkout", request: { customerId: "CUS-DEMO-001", items: [{ productId: "PRD-DEMO-001", quantity: 2 }] }, response: { orderId: "ORD-DEMO-001", status: "CREATED", total: 100000 }, error: "PRODUCT_UNAVAILABLE" },
      { name: "Batalkan Pesanan", address: "/contoh/v1/orders/cancel", trigger: "Pelanggan meminta pembatalan", request: { orderId: "ORD-DEMO-001", reason: "Perubahan kebutuhan" }, response: { orderId: "ORD-DEMO-001", status: "CANCELLED" }, error: "ORDER_NOT_CANCELLABLE" },
    ],
  },
  {
    slug: "contoh-template-api-produk", name: "Produk dan Stok", repository: "demo-product-service", type: "REST API", broker: "-",
    description: "Contoh dokumentasi layanan pencatatan produk dan penyesuaian stok. Nilai dan aturan bisnis di sini merupakan kontrak fiktif untuk demonstrasi.",
    endpoints: [
      { name: "Daftarkan Produk", address: "/contoh/v1/products", trigger: "Admin menambahkan produk", request: { sku: "SKU-DEMO-001", name: "Produk Contoh", price: 50000 }, response: { productId: "PRD-DEMO-001", status: "ACTIVE" }, error: "SKU_ALREADY_EXISTS" },
      { name: "Sesuaikan Stok", address: "/contoh/v1/products/stock", trigger: "Petugas mencatat perubahan stok", request: { productId: "PRD-DEMO-001", adjustment: 10, reason: "Penerimaan barang" }, response: { productId: "PRD-DEMO-001", availableStock: 25 }, error: "INVALID_STOCK_ADJUSTMENT" },
    ],
  },
  {
    slug: "contoh-template-api-publisher", name: "Publisher Event Notifikasi", repository: "demo-notification-publisher", type: "Publisher", broker: "Kafka",
    description: "Contoh publisher Kafka untuk event akun. Topic, payload, dan hasil pengiriman merupakan ilustrasi. Bagian Request menjelaskan pesan yang diterbitkan; Success/Failed Response menggambarkan hasil publish di aplikasi, bukan response HTTP atau pesan balasan broker.",
    endpoints: [
      { name: "Terbitkan Event Pengguna Terdaftar", address: "demo.user.registered.v1", trigger: "Pendaftaran pengguna berhasil disimpan", request: { eventId: "EVT-DEMO-001", userId: "USR-DEMO-001", email: "demo@example.com", occurredAt: "2026-12-01T03:00:00Z" }, response: { eventId: "EVT-DEMO-001", publishStatus: "ACKNOWLEDGED" }, error: "BROKER_UNAVAILABLE" },
      { name: "Terbitkan Event Reset Kata Sandi", address: "demo.user.password-reset-requested.v1", trigger: "Permintaan reset kata sandi diterima", request: { eventId: "EVT-DEMO-002", userId: "USR-DEMO-001", requestId: "RESET-DEMO-001" }, response: { eventId: "EVT-DEMO-002", publishStatus: "ACKNOWLEDGED" }, error: "EVENT_SERIALIZATION_FAILED" },
    ],
  },
  {
    slug: "contoh-template-api-subscriber", name: "Subscriber Event Pembayaran", repository: "demo-payment-subscriber", type: "Subscriber", broker: "AMQ",
    description: "Contoh subscriber AMQ untuk pemrosesan pesan pembayaran. Queue dan payload merupakan ilustrasi. Bagian Request adalah pesan masuk; Success/Failed Response menggambarkan hasil pemrosesan internal, bukan response HTTP. Kebijakan retry dan acknowledgement perlu disesuaikan dengan sistem sebenarnya.",
    endpoints: [
      { name: "Konsumsi Pembayaran Berhasil", address: "demo.payment.settled.queue", trigger: "Pesan pembayaran berhasil masuk ke queue", request: { eventId: "PAY-EVT-DEMO-001", paymentId: "PAY-DEMO-001", orderId: "ORD-DEMO-001", amount: 100000 }, response: { eventId: "PAY-EVT-DEMO-001", processingStatus: "PROCESSED" }, error: "ORDER_NOT_FOUND" },
      { name: "Konsumsi Pembayaran Gagal", address: "demo.payment.failed.queue", trigger: "Pesan pembayaran gagal masuk ke queue", request: { eventId: "PAY-EVT-DEMO-002", paymentId: "PAY-DEMO-002", orderId: "ORD-DEMO-002", reason: "Saldo tidak mencukupi" }, response: { eventId: "PAY-EVT-DEMO-002", processingStatus: "RECORDED" }, error: "INVALID_EVENT_PAYLOAD" },
    ],
  },
]

function table(rows, headerRows = 1) {
  return { type: "table", content: { type: "tableContent", headerRows, rows: rows.map(cells => ({ cells })) } }
}

function fields(value, prefix = "") {
  return Object.entries(value).flatMap(([key, item]) => {
    const name = prefix + key
    const type = Array.isArray(item) ? "array" : item === null ? "null" : typeof item === "number" ? (Number.isInteger(item) ? "integer" : "number") : typeof item
    return [[name, type, `Contoh nilai: ${typeof item === "object" ? JSON.stringify(item) : String(item)}`],
      ...(Array.isArray(item) && item[0] && typeof item[0] === "object" ? fields(item[0], name + "[].") : [])]
  })
}

function documentBlocks(module) {
  const template = templateBlocks("api")
  const detailStart = template.findIndex(block => block.type === "heading" && block.content === "3. Detail Endpoint")
  const endpointStart = template.findIndex(block => block.type === "heading" && block.content === "Endpoint 1")
  const endpointEnd = template.findIndex(block => block.type === "heading" && block.content === "Endpoint 2")
  const errorStart = template.findIndex(block => block.type === "heading" && block.content === "4. Error Code Reference")
  const prefix = template.slice(0, detailStart + 1)
  const tables = prefix.filter(block => block.type === "table")
  prefix[0].content = module.repository
  tables[0].content = table([["Versi Dokumen", "1.0"], ["Tanggal Pembuatan", "01/12/2026"], ["Nama Departemen", "IT Business Acquisition Solution"], ["Status Dokumen", "Contoh / Ilustrasi"]], 0).content
  tables[1].content = table([["Versi", "Tanggal", "Deskripsi Perubahan", "PIC"], ["1.0", "01/12/2026", "Dokumentasi awal dua endpoint contoh", "Tim Demo"]]).content
  prefix.find(block => block.content === "[Tuliskan deskripsi singkat tentang modul ini.]").content = module.description
  prefix.find(block => typeof block.content === "string" && block.content.startsWith("Versi teknologi")).content = "Konfigurasi berikut merupakan contoh spesifikasi teknis, bukan inventaris deployment yang sebenarnya."
  tables[2].content = table([["Nama Repository", "JDK", "Spring Boot", "Deploy", "App Server", "Base Image"], [module.repository, "21 (ilustrasi)", "3.x (ilustrasi)", "Container (ilustrasi)", module.type === "REST API" ? "Embedded Tomcat (ilustrasi)" : "Tidak berlaku — worker", "JRE 21 (ilustrasi)"]]).content
  tables[3].content = table([["No", "Nama Endpoint", "Tipe", "HTTP Method", "Broker"], ...module.endpoints.map((endpoint, index) => [String(index + 1), endpoint.name, module.type, module.type === "REST API" ? "POST" : "Tidak berlaku", module.broker])]).content
  const detail = module.endpoints.flatMap((endpoint, index) => {
    const blocks = structuredClone(template.slice(endpointStart, endpointEnd))
    blocks[0].content = "Endpoint " + (index + 1)
    blocks[1].content = "Nama Endpoint: " + endpoint.name
    blocks[2].content = endpoint.trigger + ". " + (module.type === "REST API" ? "Gunakan payload JSON sesuai kontrak contoh di bawah." : module.type === "Publisher" ? "Topic di bawah adalah tujuan pengiriman pesan." : "Queue di bawah adalah sumber pesan yang dikonsumsi.")
    const detailTables = blocks.filter(block => block.type === "table")
    detailTables[0].content = table([["Item", "Keterangan"], ["Tipe Service", module.type], ["Endpoint / Topic / Queue", endpoint.address], ["HTTP Method", module.type === "REST API" ? "POST" : "Tidak berlaku untuk " + module.type], ["Broker", module.broker], ["Format Data", "JSON"], ["Pemicu (Trigger)", endpoint.trigger]]).content
    const payloads = blocks.filter(block => block.type === "codeBlock")
    payloads[0].content = JSON.stringify(endpoint.request, null, 2)
    payloads[1].content = JSON.stringify(endpoint.response, null, 2)
    payloads[2].content = JSON.stringify({ code: endpoint.error, message: "Contoh kegagalan: " + endpoint.name.toLowerCase(), referenceId: "REF-DEMO-001" }, null, 2)
    detailTables[1].content = table([["Field", "Tipe Data", "Wajib", "Keterangan"], ...fields(endpoint.request).map(([name, type, description]) => [name, type, "Ya (kontrak contoh)", description])]).content
    detailTables[2].content = table([["Field", "Tipe Data", "Keterangan"], ...fields(endpoint.response)]).content
    return blocks
  })
  const errors = [
    ["Kode HTTP", "Kode Error", "Pesan", "Solusi / Tindakan"],
    ...(module.type === "REST API" ? [["200 / 201", "SUCCESS", "Request berhasil diproses", "Gunakan payload hasil sesuai endpoint"], ["400", "BAD_REQUEST", "Payload tidak sesuai kontrak", "Periksa tipe dan kelengkapan field"]] : []),
    ...module.endpoints.map(endpoint => [module.type === "REST API" ? "422" : "Tidak berlaku", endpoint.error, "Pemrosesan " + endpoint.name.toLowerCase() + " gagal", "Periksa payload dan kondisi data; telusuri referenceId"]),
    [module.type === "REST API" ? "500" : "Tidak berlaku", "PROCESSING_ERROR", "Terjadi kesalahan pemrosesan", "Periksa log layanan dan dependensi"],
  ]
  return [
    { type: "paragraph", content: "Dokumen contoh berisi kontrak fiktif untuk demonstrasi template. Bukan spesifikasi API produksi atau hasil sinkronisasi Swagger." },
    ...prefix, ...detail, template[errorStart], template[errorStart + 1], table(errors),
  ].map(block => ({ ...block, id: randomUUID() }))
}

const documents = modules.map(module => {
  const blocks = documentBlocks(module)
  const normalized = BlockNoteEditor.create({ initialContent: blocks }).document
  assert.equal(normalized.filter(block => block.type === "table").length, 11)
  assert.equal(normalized.filter(block => block.type === "codeBlock").length, 6)
  for (const block of normalized.filter(block => block.type === "codeBlock")) JSON.parse(block.content.map(part => part.text).join(""))
  assert.ok(!extractContentText(normalized).includes("[Masukkan"))
  return { title: "[Contoh API] " + module.name, slug: module.slug, blocks: normalized }
})

if (process.argv.includes("--check")) {
  console.log(`Validasi BlockNote lolos untuk ${documents.length} dokumen; masing-masing 2 endpoint lengkap, 11 tabel dan 6 payload JSON.`)
} else {
  const [spaceSlug, authorId] = process.argv.slice(2)
  if (!spaceSlug || !authorId) throw new Error("Gunakan: node --env-file=.env.local scripts/seed-api-template-examples.js <slug-ruang> <id-admin>")
  const pool = createPool()
  const client = await pool.connect()
  try {
    await client.query("BEGIN")
    const { rows: [space] } = await client.query("SELECT id FROM spaces WHERE slug = $1 FOR UPDATE", [spaceSlug])
    const { rows: [author] } = await client.query("SELECT id FROM users WHERE id = $1 AND role = 'admin' AND deactivated_at IS NULL", [authorId])
    if (!space || !author) throw new Error("Ruang atau admin aktif tidak ditemukan.")
    const { rows: [{ position }] } = await client.query("SELECT COALESCE(MAX(order_index) + 1, 0) AS position FROM pages WHERE space_id = $1 AND parent_id IS NULL", [space.id])
    let added = 0
    for (const [index, document] of documents.entries()) {
      const { rows: [page] } = await client.query(
        `INSERT INTO pages (space_id, title, slug, content_json, content_text, status, order_index, updated_by)
         VALUES ($1, $2, $3, $4, $5, 'published', $6, $7)
         ON CONFLICT (space_id, slug) DO NOTHING RETURNING id`,
        [space.id, document.title, document.slug, JSON.stringify(document.blocks), extractContentText(document.blocks), Number(position) + index, author.id],
      )
      if (!page) continue
      await client.query("INSERT INTO page_revisions (page_id, title, content_json, saved_by) VALUES ($1, $2, $3, $4)", [page.id, document.title, JSON.stringify(document.blocks), author.id])
      added++
      console.log(document.title)
    }
    await client.query("COMMIT")
    console.log(`${added} dokumen ditambahkan; ${documents.length - added} dilewati karena slug sudah ada.`)
  } catch (error) {
    await client.query("ROLLBACK")
    throw error
  } finally {
    client.release()
    await pool.end()
  }
}
