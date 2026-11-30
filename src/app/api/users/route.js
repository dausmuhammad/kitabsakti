import { adminFields, requiredText, roles } from "@/lib/admin-fields"
import { editorEndpoint, fail, uuidPattern } from "@/lib/editor-endpoint"
import { transaction } from "@/lib/page-writes"
import { hashPassword } from "@/lib/password"
import { database } from "@/lib/session"

const adminOnly = { admin: true }

export const GET = editorEndpoint(async () => {
  const { rows } = await database().query(
    `SELECT id, name, email, role, deactivated_at
     FROM users ORDER BY deactivated_at NULLS FIRST, name, email`,
  )
  return rows
}, adminOnly)

export const POST = editorEndpoint(async request => {
  const body = await adminFields(request)
  const name = requiredText(body.name, "Nama", 80)
  const email = requiredText(body.email, "Email", 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, "Email tidak valid.")
  if (!roles.includes(body.role)) fail(400, "Peran tidak valid.")
  if (typeof body.password !== "string" || body.password.length < 12 || body.password.length > 256) {
    fail(400, "Kata sandi harus berisi 12–256 karakter.")
  }

  const { rowCount } = await database().query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING`,
    [name, email, await hashPassword(body.password), body.role],
  )
  if (!rowCount) fail(409, "Email ini sudah dipakai.")
  return { ok: true }
}, adminOnly)

export const PATCH = editorEndpoint(async (request, _params, actor) => {
  const { id, role, deactivate } = await adminFields(request)
  if (!uuidPattern.test(id)) fail(404, "Pengguna tidak ditemukan.")
  if (deactivate === true ? role !== undefined : deactivate !== undefined || !roles.includes(role)) {
    fail(400, "Perubahan pengguna tidak valid.")
  }
  return transaction(async client => {
    await client.query("LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE")
    const { rows } = await client.query("SELECT id, role, deactivated_at FROM users WHERE id IN ($1, $2)", [actor.id, id])
    if (!rows.some(user => user.id === actor.id && user.role === "admin" && !user.deactivated_at)) fail(403, "Forbidden")
    const target = rows.find(user => user.id === id)
    if (!target) fail(404, "Pengguna tidak ditemukan.")
    if (target.deactivated_at) fail(409, "Pengguna sudah nonaktif.")
    if (target.role === "admin" && (deactivate || role !== "admin")) {
      const { rowCount } = await client.query(
        "SELECT 1 FROM users WHERE id <> $1 AND role = 'admin' AND deactivated_at IS NULL LIMIT 1", [id],
      )
      if (!rowCount) fail(409, "Minimal satu admin aktif diperlukan.")
    }

    if (deactivate) {
      await client.query("UPDATE users SET deactivated_at = clock_timestamp() WHERE id = $1", [id])
      await client.query("DELETE FROM sessions WHERE user_id = $1", [id])
    } else {
      await client.query("UPDATE users SET role = $2 WHERE id = $1", [id, role])
    }
    return { ok: true }
  })
}, adminOnly)
