import { adminFields, optionalText, requiredText } from "@/lib/admin-fields"
import { editorEndpoint, fail, uuidPattern } from "@/lib/editor-endpoint"
import { transaction } from "@/lib/page-writes"
import { database } from "@/lib/session"

const adminOnly = { admin: true }

export const GET = editorEndpoint(async () => {
  const { rows } = await database().query(
    "SELECT id, name, slug, icon, description FROM spaces ORDER BY order_index, name, id",
  )
  return rows
}, adminOnly)

function spaceDetails(body) {
  return [
    requiredText(body.name, "Nama ruang", 80),
    optionalText(body.icon, "Ikon", 16),
    optionalText(body.description, "Deskripsi", 500),
  ]
}

export const POST = editorEndpoint(async request => {
  const body = await adminFields(request)
  const [name, icon, description] = spaceDetails(body)
  const slug = requiredText(body.slug, "Slug", 80)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) fail(400, "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.")

  return transaction(async client => {
    await client.query("LOCK TABLE spaces IN SHARE ROW EXCLUSIVE MODE")
    const { rowCount } = await client.query(
      `INSERT INTO spaces (name, slug, icon, description, order_index)
       VALUES ($1, $2, $3, $4, (SELECT COALESCE(MAX(order_index) + 1, 0) FROM spaces))
       ON CONFLICT (slug) DO NOTHING`,
      [name, slug, icon, description],
    )
    if (!rowCount) fail(409, "Slug ini sudah dipakai.")
    return { ok: true }
  })
}, adminOnly)

export const PATCH = editorEndpoint(async request => {
  const body = await adminFields(request)
  if (!uuidPattern.test(body.id)) fail(404, "Ruang tidak ditemukan.")

  return transaction(async client => {
    if (body.move !== undefined) {
      if (!["up", "down"].includes(body.move)) fail(400, "Arah perpindahan tidak valid.")
      await client.query("LOCK TABLE spaces IN SHARE ROW EXCLUSIVE MODE")
      const { rows } = await client.query("SELECT id FROM spaces ORDER BY order_index, name, id")
      const ids = rows.map(space => space.id)
      const index = ids.indexOf(body.id)
      if (index === -1) fail(404, "Ruang tidak ditemukan.")
      const adjacent = index + (body.move === "up" ? -1 : 1)
      if (adjacent >= 0 && adjacent < ids.length) {
        const [id] = ids.splice(index, 1)
        ids.splice(adjacent, 0, id)
        await client.query(
          `UPDATE spaces SET order_index = ordering.position - 1
           FROM unnest($1::uuid[]) WITH ORDINALITY AS ordering(id, position)
           WHERE spaces.id = ordering.id`,
          [ids],
        )
      }
    } else {
      const { rowCount } = await client.query(
        "UPDATE spaces SET name = $2, icon = $3, description = $4 WHERE id = $1", [body.id, ...spaceDetails(body)],
      )
      if (!rowCount) fail(404, "Ruang tidak ditemukan.")
    }
    return { ok: true }
  })
}, adminOnly)

export const DELETE = editorEndpoint(async request => {
  const { id } = await adminFields(request)
  if (!uuidPattern.test(id)) fail(404, "Ruang tidak ditemukan.")

  return transaction(async client => {
    await client.query("LOCK TABLE spaces IN SHARE ROW EXCLUSIVE MODE")
    const { rowCount } = await client.query("SELECT id FROM spaces WHERE id = $1 FOR UPDATE", [id])
    if (!rowCount) fail(404, "Ruang tidak ditemukan.")
    const pages = await client.query("SELECT 1 FROM pages WHERE space_id = $1 LIMIT 1", [id])
    if (pages.rowCount) fail(409, "Ruang masih berisi halaman.")
    await client.query("DELETE FROM spaces WHERE id = $1", [id])
    return { ok: true }
  })
}, adminOnly)
