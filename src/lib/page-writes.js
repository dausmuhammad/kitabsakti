import "server-only"
import { database } from "./session"
import { extractContentText } from "./content-extractor"
import { documentationBlockConfigs } from "./documentation-blocks"
import { fail, uuidPattern } from "./editor-endpoint"

export async function transaction(operation) {
  const client = await database().connect()
  try {
    await client.query("BEGIN")
    const result = await operation(client)
    await client.query("COMMIT")
    return result
  } catch (error) {
    await client.query("ROLLBACK")
    throw error
  } finally {
    client.release()
  }
}

export function validTitle(title) {
  if (typeof title !== "string" || !title.trim() || title.trim().length > 200) {
    fail(400, "Judul harus berisi 1–200 karakter.")
  }
  return title.trim()
}

export function checkPageId(pageId) {
  if (!uuidPattern.test(pageId)) fail(404, "Halaman tidak ditemukan.")
}

const allowedTypes = new Set(["paragraph", "heading", "quote", "codeBlock", "bulletListItem", "numberedListItem",
  "checkListItem", "toggleListItem", "table", "file", "image", "video", "audio", "divider",
  ...Object.keys(documentationBlockConfigs)])

export function checkBlocks(blocks, depth = 0) {
  if (!Array.isArray(blocks) || depth > 24) fail(400, "Konten halaman tidak valid.")
  for (const block of blocks) {
    if (!block || !allowedTypes.has(block.type)) fail(400, "Tipe blok tidak valid.")
    if (Object.hasOwn(documentationBlockConfigs, block.type)) {
      const config = documentationBlockConfigs[block.type]
      const props = block.props
      if (props !== undefined && (!props || typeof props !== "object" || Array.isArray(props))) {
        fail(400, "Properti blok tidak valid.")
      }
      for (const [key, rule] of Object.entries(config.propSchema)) {
        const value = props?.[key]
        if (value !== undefined && (typeof value !== typeof rule.default || (rule.values && !rule.values.includes(value)))) {
          fail(400, "Properti blok tidak valid.")
        }
      }
      if (block.type === "mermaid" && props?.code?.length > 25000) fail(400, "Sintaks Mermaid terlalu panjang.")
    }
    if (block.children !== undefined) checkBlocks(block.children, depth + 1)
  }
}

export async function lockPage(client, pageId, version) {
  checkPageId(pageId)
  const { rows: [page] } = await client.query(
    "SELECT *, xmin::text AS version FROM pages WHERE id = $1 FOR UPDATE", [pageId],
  )
  if (!page) fail(404, "Halaman tidak ditemukan.")
  if (version !== page.version) fail(409, "Halaman sudah berubah. Muat ulang halaman sebelum melanjutkan.")
  return page
}

export async function snapshot(client, page, userId) {
  await client.query(
    "INSERT INTO page_revisions (page_id, title, content_json, saved_by) VALUES ($1, $2, $3, $4)",
    [page.id, page.title, JSON.stringify(page.content_json), userId],
  )
}

export async function updatePage(client, page, { title, blocks, status }, userId) {
  const { rows: [result] } = await client.query(
    `UPDATE pages SET title = $2, content_json = $3, content_text = $4,
      status = $5, updated_by = $6, updated_at = clock_timestamp()
     WHERE id = $1 RETURNING xmin::text AS version, updated_at`,
    [page.id, title, JSON.stringify(blocks), extractContentText(blocks), status, userId],
  )
  return result
}
