import assert from "node:assert/strict"
import { createPool } from "../src/lib/db.js"
import { parseOpenApi, planCatalogSync } from "../src/lib/api-catalog-spec.js"

function schema(value) {
  if (Array.isArray(value)) return { type: "array", items: value.length ? schema(value[0]) : {} }
  if (value && typeof value === "object") return { type: "object", properties: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, schema(item)])) }
  return { type: value === null ? "null" : Number.isInteger(value) ? "integer" : typeof value }
}
function jsonContent(example) {
  return { "application/json": { schema: schema(example), example } }
}
function operation(title, tag, { parameters = [], request, response, status = "200", auth = true } = {}) {
  return {
    summary: title, tags: [tag], description: title + ". Kontrak fiktif untuk demonstrasi API Catalog; bukan endpoint kitabsakti.",
    parameters, security: auth ? [{ bearerAuth: [] }] : [],
    ...(request ? { requestBody: { required: true, content: jsonContent(request) } } : {}),
    responses: {
      [status]: { description: "Contoh response berhasil", content: jsonContent(response ?? { status: "ok" }) },
      "400": { description: "Input tidak valid", content: jsonContent({ code: "INVALID_INPUT", message: "Periksa data yang dikirim." }) },
      ...(auth ? { "401": { description: "Autentikasi diperlukan", content: jsonContent({ code: "UNAUTHORIZED", message: "Token contoh tidak valid." }) } } : {}),
    },
  }
}
const pageParameters = [
  { name: "page", in: "query", description: "Nomor halaman", schema: { type: "integer", minimum: 1, default: 1 } },
  { name: "limit", in: "query", description: "Jumlah data per halaman", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 } },
]
const pathParameter = name => ({ name, in: "path", required: true, description: "ID fiktif data yang dipilih", schema: { type: "string" } })
const user = { id: "USR-DEMO-001", name: "Pengguna Demo", email: "demo@example.com", status: "ACTIVE" }
const order = { id: "ORD-DEMO-001", customerId: "CUS-DEMO-001", status: "CREATED", total: 100000 }
const product = { id: "PRD-DEMO-001", sku: "SKU-DEMO-001", name: "Produk Contoh", stock: 25, price: 50000 }
function spec(title, host, paths) {
  return { openapi: "3.0.3", info: { title, version: "1.0.0", description: "Snapshot OpenAPI contoh, bukan koneksi layanan produksi." }, servers: [{ url: "https://" + host + ".example.com" }], components: { securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } } }, paths }
}
const identity = spec("Identity Service Demo", "identity", {
  "/demo/v1/users": { get: operation("Daftar pengguna", "Users", { parameters: pageParameters, response: { data: [user], total: 1 } }) },
  "/demo/v1/users/{userId}": { get: operation("Detail pengguna", "Users", { parameters: [pathParameter("userId")], response: user }) },
})
const nextIdentity = structuredClone(identity)
nextIdentity.info.version = "1.1.0"
nextIdentity.paths["/demo/v1/users"].get.description = "Daftar pengguna dengan pagination dan filter status. Perubahan contoh dari snapshot 1.1.0."
nextIdentity.paths["/demo/v1/users"].get.parameters.push({ name: "status", in: "query", schema: { type: "string", enum: ["ACTIVE", "INACTIVE"] } })
nextIdentity.paths["/demo/v1/users"].post = operation("Registrasi pengguna dari OpenAPI", "Users", { request: { name: "Pengguna Demo", email: "demo@example.com" }, response: user, status: "201" })
nextIdentity.paths["/demo/v1/users/roles"] = { get: operation("Daftar peran pengguna", "Roles", { response: { data: ["admin", "editor"] } }) }
delete nextIdentity.paths["/demo/v1/users/{userId}"]

const samples = [
  {
    name: "[Contoh] Identity Service", visibility: "public", spec: identity, pending: nextIdentity,
    description: "Demo katalog campuran pengguna dan autentikasi. Snapshot OpenAPI diimpor dari data contoh, belum terhubung URL Swagger. Admin dapat meninjau contoh perubahan dan konflik tertunda.",
    manual: [
      { method: "POST", path: "/demo/v1/users", definition: operation("Buat pengguna internal", "Users", { request: { name: "Pengguna Demo", email: "demo@example.com", department: "Engineering" }, response: user, status: "201" }) },
      { method: "POST", path: "/demo/v1/users/invite", definition: operation("Undang pengguna", "Invitations", { request: { email: "demo@example.com", role: "editor" }, response: { invitationId: "INV-DEMO-001", status: "SENT" }, status: "202" }) },
    ],
  },
  {
    name: "[Contoh] Order Service", visibility: "public",
    description: "Kontrak fiktif pembuatan dan pelacakan pesanan. Berisi tiga endpoint snapshot OpenAPI dan satu endpoint manual pembatalan; bukan layanan transaksi sebenarnya.",
    spec: spec("Order Service Demo", "orders", {
      "/demo/v1/orders": {
        get: operation("Daftar pesanan", "Orders", { parameters: pageParameters, response: { data: [order], total: 1 } }),
        post: operation("Buat pesanan", "Orders", { request: { customerId: "CUS-DEMO-001", items: [{ productId: "PRD-DEMO-001", quantity: 2 }] }, response: order, status: "201" }),
      },
      "/demo/v1/orders/{orderId}": { get: operation("Detail pesanan", "Orders", { parameters: [pathParameter("orderId")], response: order }) },
    }),
    manual: [{ method: "POST", path: "/demo/v1/orders/cancel", definition: operation("Batalkan pesanan", "Cancellations", { request: { orderId: "ORD-DEMO-001", reason: "Perubahan kebutuhan" }, response: { id: "ORD-DEMO-001", status: "CANCELLED" } }) }],
  },
  {
    name: "[Contoh] Inventory Service", visibility: "public",
    description: "Contoh katalog produk dan stok. Menunjukkan parameter path/query, response publik tanpa autentikasi, serta penyesuaian stok yang memerlukan token.",
    spec: spec("Inventory Service Demo", "inventory", {
      "/demo/v1/products": { get: operation("Daftar produk", "Products", { parameters: pageParameters, response: { data: [product] }, auth: false }) },
      "/demo/v1/products/{productId}": { get: operation("Detail produk", "Products", { parameters: [pathParameter("productId")], response: product, auth: false }) },
      "/demo/v1/products/{productId}/stock": { patch: operation("Sesuaikan stok", "Stock", { parameters: [pathParameter("productId")], request: { adjustment: 10, reason: "Penerimaan barang" }, response: { productId: product.id, availableStock: 35 } }) },
    }),
    manual: [{ method: "POST", path: "/demo/v1/products/export", definition: operation("Export katalog produk", "Exports", { request: { format: "csv", includeInactive: false }, response: { exportId: "EXP-DEMO-001", status: "QUEUED" }, status: "202" }) }],
  },
  {
    name: "[Contoh] Notification Service", visibility: "internal",
    description: "Contoh layanan internal yang hanya terlihat setelah masuk. Endpoint legacy diberi penanda tidak ada di sumber terbaru. Semua pesan dan alamat penerima adalah data dummy.",
    spec: spec("Notification Service Demo", "notifications", {
      "/demo/v1/notifications": { get: operation("Riwayat notifikasi", "Notifications", { parameters: pageParameters, response: { data: [{ id: "NTF-DEMO-001", channel: "email", status: "SENT" }] } }) },
      "/demo/v1/notifications/legacy": { get: operation("Riwayat notifikasi legacy", "Legacy", { response: { data: [] } }) },
    }),
    missing: "/demo/v1/notifications/legacy",
    manual: [{ method: "POST", path: "/demo/v1/notifications/resend", definition: operation("Kirim ulang notifikasi", "Notifications", { request: { notificationId: "NTF-DEMO-001" }, response: { status: "QUEUED" }, status: "202" }) }],
  },
]

const prepared = samples.map(sample => {
  const imported = parseOpenApi(sample.spec).map(endpoint => ({ ...endpoint, source: "openapi", missing: endpoint.path === sample.missing }))
  const manual = sample.manual.map(endpoint => ({ ...parseOpenApi(spec("Manual", "demo", { [endpoint.path]: { [endpoint.method.toLowerCase()]: endpoint.definition } }))[0], source: "manual", missing: false }))
  const endpoints = [...imported, ...manual]
  const plan = sample.pending ? planCatalogSync(endpoints, parseOpenApi(sample.pending)) : []
  return { ...sample, endpoints, plan }
})
assert.equal(prepared.reduce((count, sample) => count + sample.endpoints.length, 0), 15)
assert.deepEqual(new Set(prepared[0].plan.map(change => change.kind)), new Set(["updated", "conflict", "added", "missing"]))

if (process.argv.includes("--check")) {
  console.log("Valid: 4 layanan, 15 endpoint (10 snapshot OpenAPI, 5 manual), 1 endpoint missing, dan 1 tinjauan sinkronisasi.")
} else {
  const pool = createPool()
  const client = await pool.connect()
  try {
    await client.query("BEGIN")
    await client.query("SELECT pg_advisory_xact_lock(hashtext('kitabsakti:seed-catalog-examples:v1'))")
    const { rows: [admin] } = await client.query("SELECT id FROM users WHERE role='admin' AND deactivated_at IS NULL ORDER BY created_at LIMIT 1")
    if (!admin) throw new Error("Admin aktif tidak ditemukan.")
    let inserted = 0
    for (const sample of prepared) {
      const existing = await client.query("SELECT id FROM api_services WHERE name=$1", [sample.name])
      if (existing.rowCount) { console.log("Dilewati: " + sample.name); continue }
      const { rows: [service] } = await client.query(`INSERT INTO api_services(name,description,visibility,created_by,last_synced_at)
        VALUES($1,$2,$3,$4,now()) RETURNING id,revision`, [sample.name,sample.description,sample.visibility,admin.id])
      for (const endpoint of sample.endpoints) {
        await client.query(`INSERT INTO api_endpoints(service_id,method,path,title,tags,definition,source,notes,missing)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [service.id,endpoint.method,endpoint.path,endpoint.title,endpoint.tags,JSON.stringify(endpoint.definition),endpoint.source,
          "Catatan internal contoh: payload menggunakan data dummy. Catatan ini tetap tersimpan setelah sinkronisasi; tidak terlihat oleh publik.",endpoint.missing])
      }
      await client.query("INSERT INTO api_sync_runs(service_id,base_revision,spec,status,applied_at) VALUES($1,$2,$3,'applied',now())", [service.id,service.revision,JSON.stringify(sample.spec)])
      if (sample.pending) await client.query("INSERT INTO api_sync_runs(service_id,base_revision,spec) VALUES($1,$2,$3)", [service.id,service.revision,JSON.stringify(sample.pending)])
      inserted++
      console.log(`${sample.name}: ${sample.endpoints.length} endpoint, ${sample.visibility}.`)
    }
    await client.query("COMMIT")
    console.log(`${inserted} layanan contoh ditambahkan. Tidak ada URL sumber atau jadwal otomatis yang diaktifkan.`)
  } catch (error) { await client.query("ROLLBACK"); throw error }
  finally { client.release(); await pool.end() }
}
