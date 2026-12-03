import { parseOpenApi, planCatalogSync, catalogMethods } from "./api-catalog-spec.js"
import { parseCatalogSpec } from "./api-catalog-import.js"
import { catalogTeams } from "./catalog-teams.js"
import { catalogError, sourceUrl, encryptSecret, fetchOpenApi } from "./api-catalog-fetch.js"

const fail = (status, message) => { throw catalogError(status, message) }
export const isCatalogEditor = user => ["editor", "admin"].includes(user?.role)
export const isCatalogAdmin = user => user?.role === "admin"
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
export function catalogId(id) { if (!uuid.test(id ?? "")) fail(404, "Data katalog tidak ditemukan."); return id }
function text(value, name, max = 200) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max || /\0/.test(value)) fail(400, name + " tidak valid.")
  return value.trim()
}
async function transaction(pool, operation) {
  const client = await pool.connect()
  try { await client.query("BEGIN"); const result = await operation(client); await client.query("COMMIT"); return result }
  catch (error) { await client.query("ROLLBACK"); throw error }
  finally { client.release() }
}
export async function serviceById(db, id, user, lock = false) {
  const { rows: [service] } = await db.query("SELECT * FROM api_services WHERE id = $1" + (lock ? " FOR UPDATE" : ""), [catalogId(id)])
  if (!service || (!isCatalogEditor(user) && service.visibility !== "public")) fail(404, "Layanan tidak ditemukan.")
  return service
}
export function safeService(service, user) {
  const { auth_secret, auth_type, auth_header, source_url, sync_error, next_sync_at, interval_minutes, ...visible } = service
  return isCatalogAdmin(user) ? { ...visible, source_url, auth_type, auth_header, has_secret: Boolean(auth_secret), sync_error, next_sync_at, interval_minutes } : visible
}
export async function listCatalog(db, user) {
  const { rows } = await db.query(`SELECT s.*, count(e.id)::int AS endpoint_count
    FROM api_services s LEFT JOIN api_endpoints e ON e.service_id = s.id
    WHERE $1::boolean OR s.visibility = 'public' GROUP BY s.id ORDER BY s.created_at, s.id`, [isCatalogEditor(user)])
  return rows.map(service => safeService(service, user))
}
export async function searchCatalog(db, query, user) {
  const { rows } = await db.query(`SELECT e.id,e.title,e.method,e.path,s.id AS service_id,s.name AS service_name
    FROM api_endpoints e JOIN api_services s ON s.id=e.service_id
    WHERE ($1::boolean OR s.visibility='public') AND
      (strpos(lower(e.title),lower($2))>0 OR strpos(lower(e.path),lower($2))>0 OR strpos(lower(s.name),lower($2))>0)
    ORDER BY s.name,e.path,e.method LIMIT 15`,[isCatalogEditor(user),query])
  return rows.map(item => ({title:item.method+" "+item.title,space:"API · "+item.service_name,href:`/api-catalog/${item.service_id}?endpoint=${item.id}`}))
}
export async function catalogDetail(db, id, user) {
  const service = await serviceById(db, id, user)
  const { rows: endpoints } = await db.query("SELECT * FROM api_endpoints WHERE service_id = $1 ORDER BY tags, path, method", [service.id])
  if (!isCatalogEditor(user)) for (const endpoint of endpoints) delete endpoint.notes
  const { rows: [pending] } = isCatalogAdmin(user) ? await db.query("SELECT id FROM api_sync_runs WHERE service_id = $1 AND status = 'pending' AND base_revision = $2 ORDER BY created_at DESC LIMIT 1", [service.id, service.revision]) : { rows: [] }
  return { service: safeService(service, user), endpoints, pendingRunId: pending?.id ?? null }
}
export async function saveService(db, user, body, id) {
  if (!isCatalogAdmin(user)) fail(403, "Hanya admin yang dapat mengelola layanan.")
  return transaction(db, async client => {
    const previous = id ? await serviceById(client, id, user, true) : null
    const teamCode = body.team_code ?? previous?.team_code ?? null
    if (teamCode !== null && !catalogTeams.some(team => team.code === teamCode)) fail(400, "Tim pemilik tidak valid.")
    if (previous && body.revision !== previous.revision) fail(409, "Layanan berubah. Muat ulang sebelum menyimpan.")
    if (body.action === "team") {
      if (!previous || !teamCode) fail(400, "Pilih tim pemilik layanan.")
      const { rows: [assigned] } = await client.query("UPDATE api_services SET team_code=$1,revision=revision+1 WHERE id=$2 RETURNING *", [teamCode, previous.id])
      return safeService(assigned, user)
    }
    const name = text(body.name, "Nama layanan", 80)
    if (body.description !== undefined && (typeof body.description !== "string" || body.description.length > 2000)) fail(400, "Deskripsi maksimum 2000 karakter.")
    const description = body.description ?? ""
    if (!["internal", "public"].includes(body.visibility)) fail(400, "Visibilitas tidak valid.")
    if (body.source_url !== undefined && body.source_url !== null && typeof body.source_url !== "string") fail(400, "URL sumber tidak valid.")
    const url = body.source_url?.trim() ? sourceUrl(body.source_url.trim()).href : null
    const authType = url ? body.auth_type ?? "none" : "none"
    if (!["none", "bearer", "header"].includes(authType)) fail(400, "Jenis autentikasi tidak valid.")
    const header = authType === "header" ? text(body.auth_header, "Nama header", 100) : null
    if (header && (!/^[a-z0-9-]+$/i.test(header) || ["host", "connection", "content-length", "transfer-encoding", "accept-encoding"].includes(header.toLowerCase()))) fail(400, "Header autentikasi tidak diizinkan.")
    let secret = null
    if (authType !== "none") {
      if (body.auth_secret) {
        const value = text(body.auth_secret, "Kredensial", 4096)
        if (/[\r\n]/.test(value)) fail(400, "Kredensial tidak boleh mengandung baris baru.")
        secret = encryptSecret(value)
      } else if (previous?.auth_type === authType && previous?.source_url === url && previous?.auth_header === header) secret = previous.auth_secret
      if (!secret) fail(400, "Masukkan token atau API key untuk mengakses spesifikasi OpenAPI.")
    }
    const interval = Number(body.interval_minutes ?? 0)
    if (![0, 15, 60, 1440].includes(interval) || (!url && interval)) fail(400, "Jadwal sinkronisasi tidak valid.")
    const values = [name, description, body.visibility, url, authType, header, secret, interval]
    let service
    if (previous) {
      const result = await client.query(`UPDATE api_services SET name=$1,description=$2,visibility=$3,source_url=$4,
        auth_type=$5,auth_header=$6,auth_secret=$7,interval_minutes=$8,next_sync_at=CASE WHEN $8>0 THEN now() ELSE NULL END,
        revision=revision+1,sync_error=NULL WHERE id=$9 RETURNING *`, [...values, id])
      service = result.rows[0]
    } else {
      const result = await client.query(`INSERT INTO api_services(name,description,visibility,source_url,auth_type,auth_header,auth_secret,interval_minutes,created_by,next_sync_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,CASE WHEN $8>0 THEN now() ELSE NULL END) RETURNING *`, [...values, user.id])
      service = result.rows[0]
    }
    const { rows: [assigned] } = await client.query("UPDATE api_services SET team_code=$1 WHERE id=$2 RETURNING *", [teamCode, service.id])
    return safeService(assigned, user)
  })
}
export async function saveEndpoint(db, user, serviceId, body, endpointId) {
  if (!isCatalogEditor(user)) fail(403, "Akses editor diperlukan.")
  return transaction(db, async client => {
    const service = await serviceById(client, serviceId, user, true)
    if (body.revision !== service.revision) fail(409, "Katalog berubah. Muat ulang sebelum menyimpan.")
    const { rows: [previous] } = endpointId ? await client.query("SELECT * FROM api_endpoints WHERE id=$1 AND service_id=$2", [catalogId(endpointId), service.id]) : { rows: [] }
    if (endpointId && !previous) fail(404, "Endpoint tidak ditemukan.")
    let result
    if (body.action === "examples") {
      if (!previous || previous.source !== "openapi") fail(400, "Contoh tambahan hanya untuk endpoint OpenAPI.")
      const examples = body.examples
      if (!examples || typeof examples !== "object" || Array.isArray(examples) || JSON.stringify(examples).length > 100000) fail(400, "Contoh payload tidak valid atau terlalu besar.")
      for (const [key, values] of Object.entries(examples)) {
        if (!/^(request|[1-5][0-9]{2}|[1-5]XX|default)$/.test(key) || !values || typeof values !== "object" || Array.isArray(values)) fail(400, "Kelompok contoh tidak valid.")
        for (const type of Object.keys(values)) if (!/^[\w.+-]+\/[\w.+-]+$/.test(type)) fail(400, "Media type contoh tidak valid.")
      }
      result = await client.query("UPDATE api_endpoints SET payload_examples=$1,updated_at=now() WHERE id=$2 RETURNING *", [JSON.stringify(examples), previous.id])
    } else if (body.action === "notes") {
      if (!previous || typeof body.notes !== "string" || body.notes.length > 20000) fail(400, "Catatan tidak valid.")
      result = await client.query("UPDATE api_endpoints SET notes=$1,updated_at=now() WHERE id=$2 RETURNING *", [body.notes, previous.id])
    } else {
      if (previous?.source === "openapi") fail(400, "Detail endpoint ini mengikuti spesifikasi OpenAPI. Gunakan Catatan tim untuk menambahkan informasi internal.")
      const method = text(body.method, "Method", 10).toUpperCase()
      const path = text(body.path, "Path", 1000)
      if (!catalogMethods.includes(method) || !path.startsWith("/") || /[\s?#]/.test(path)) fail(400, "Method atau path tidak valid.")
      const title = text(body.title, "Judul")
      const definition = body.definition
      if (!definition || typeof definition !== "object" || Array.isArray(definition) || JSON.stringify(definition).length > 100000) fail(400, "Definisi endpoint tidak valid atau terlalu besar.")
      parseOpenApi({ openapi: "3.0.3", info: { title: "Manual", version: "1" }, paths: { [path]: { [method.toLowerCase()]: definition } } })
      const tags = Array.isArray(body.tags) ? body.tags.map(tag => text(tag, "Tag", 80)).slice(0, 10) : []
      const duplicate = await client.query("SELECT 1 FROM api_endpoints WHERE service_id=$1 AND method=$2 AND path=$3 AND ($4::uuid IS NULL OR id<>$4)", [service.id, method, path, previous?.id ?? null])
      if (duplicate.rowCount) fail(409, "Method dan path sudah ada di layanan ini.")
      result = previous ? await client.query("UPDATE api_endpoints SET method=$1,path=$2,title=$3,tags=$4,definition=$5,updated_at=now() WHERE id=$6 RETURNING *", [method,path,title,tags,JSON.stringify(definition),previous.id]) :
        await client.query("INSERT INTO api_endpoints(service_id,method,path,title,tags,definition,source) VALUES($1,$2,$3,$4,$5,$6,'manual') RETURNING *", [service.id,method,path,title,tags,JSON.stringify(definition)])
    }
    await client.query("UPDATE api_services SET revision=revision+1 WHERE id=$1", [service.id])
    return result.rows[0]
  })
}
export async function deleteService(db, user, serviceId, body) {
  if (!isCatalogAdmin(user)) fail(403, "Hanya admin yang dapat menghapus layanan.")
  return transaction(db, async client => {
    const service = await serviceById(client, serviceId, user, true)
    if (body.revision !== service.revision) fail(409, "Layanan berubah. Muat ulang sebelum menghapus.")
    await client.query("DELETE FROM api_services WHERE id=$1", [service.id])
    return { ok: true }
  })
}

export async function deleteEndpoint(db, user, serviceId, endpointId, body) {
  if (!isCatalogEditor(user)) fail(403, "Akses editor diperlukan.")
  return transaction(db, async client => {
    const service = await serviceById(client, serviceId, user, true)
    if (body.revision !== service.revision) fail(409, "Katalog berubah. Muat ulang sebelum menghapus.")
    const { rows: [endpoint] } = await client.query("SELECT id,source FROM api_endpoints WHERE id=$1 AND service_id=$2", [catalogId(endpointId), service.id])
    if (!endpoint) fail(404, "Endpoint tidak ditemukan.")
    if (endpoint.source !== "manual") fail(400, "Endpoint dari OpenAPI tidak dapat dihapus melalui katalog. Kelola endpoint ini melalui spesifikasi sumber.")
    await client.query("DELETE FROM api_endpoints WHERE id=$1 AND service_id=$2", [endpoint.id, service.id])
    await client.query("UPDATE api_services SET revision=revision+1 WHERE id=$1", [service.id])
    return { ok: true }
  })
}

export async function prepareSync(db, serviceId, user, { fetchSpec = fetchOpenApi } = {}) {
  const service = await serviceById(db, serviceId, user)
  if (!isCatalogAdmin(user)) fail(403, "Hanya admin yang dapat sinkronisasi.")
  if (!service.source_url) fail(400, "Hubungkan URL OpenAPI terlebih dahulu.")
  let spec
  try { spec = await fetchSpec(service); await parseCatalogSpec(spec) }
  catch (error) {
    await db.query("UPDATE api_services SET last_checked_at=now(),sync_error=$2 WHERE id=$1 AND revision=$3", [service.id, error.status ? error.message : "Sinkronisasi gagal.",service.revision])
    throw error
  }
  return transaction(db, async client => {
    const current = await serviceById(client, service.id, user, true)
    if (current.revision !== service.revision) fail(409, "Layanan berubah saat sinkronisasi. Coba lagi.")
    await client.query("UPDATE api_sync_runs SET status='superseded' WHERE service_id=$1 AND status='pending'", [service.id])
    const { rows: [run] } = await client.query("INSERT INTO api_sync_runs(service_id,base_revision,spec) VALUES($1,$2,$3) RETURNING id", [service.id,service.revision,JSON.stringify(spec)])
    await client.query("UPDATE api_services SET last_checked_at=now(),sync_error=NULL WHERE id=$1", [service.id])
    return reviewSync(client, service.id, run.id, user)
  })
}
export async function reviewSync(db, serviceId, runId, user) {
  if (!isCatalogAdmin(user)) fail(403, "Hanya admin yang dapat meninjau sinkronisasi.")
  const service = await serviceById(db, serviceId, user)
  const { rows: [run] } = await db.query("SELECT * FROM api_sync_runs WHERE id=$1 AND service_id=$2 AND status='pending'", [catalogId(runId), service.id])
  if (!run || run.base_revision !== service.revision) fail(409, "Tinjauan kedaluwarsa. Jalankan sinkronisasi lagi.")
  const { rows } = await db.query("SELECT * FROM api_endpoints WHERE service_id=$1", [service.id])
  return { id: run.id, changes: planCatalogSync(rows, await parseCatalogSpec(run.spec)) }
}
export async function applySync(db, serviceId, runId, choices, user) {
  if (!isCatalogAdmin(user)) fail(403, "Hanya admin yang dapat menerapkan sinkronisasi.")
  return transaction(db, async client => {
    const service = await serviceById(client, serviceId, user, true)
    const review = await reviewSync(client, service.id, runId, user)
    for (const change of review.changes) {
      if (change.kind === "unchanged") continue
      if (change.kind === "conflict") {
        if (!choices || !Object.hasOwn(choices, change.key) || !["manual", "openapi"].includes(choices[change.key])) fail(400, "Pilih penyelesaian untuk setiap konflik.")
        if (choices[change.key] === "manual") continue
      }
      if (change.kind === "missing") { await client.query("UPDATE api_endpoints SET missing=true,updated_at=now() WHERE id=$1", [change.previous.id]); continue }
      const item = change.incoming
      await client.query(`INSERT INTO api_endpoints(service_id,method,path,title,tags,definition,source)
        VALUES($1,$2,$3,$4,$5,$6,'openapi') ON CONFLICT(service_id,method,path)
        DO UPDATE SET title=excluded.title,tags=excluded.tags,definition=excluded.definition,source='openapi',missing=false,updated_at=now()`,
      [service.id,item.method,item.path,item.title,item.tags,JSON.stringify(item.definition)])
    }
    await client.query("UPDATE api_sync_runs SET status='applied',applied_at=now() WHERE id=$1", [runId])
    await client.query("UPDATE api_services SET revision=revision+1,last_synced_at=now(),sync_error=NULL WHERE id=$1", [service.id])
    return { ok: true }
  })
}
