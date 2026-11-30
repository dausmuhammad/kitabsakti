import { randomUUID } from "node:crypto"
import { editorEndpoint, fail, uuidPattern } from "@/lib/editor-endpoint"
import { docTemplates, templateBlocks } from "@/lib/doc-templates"
import { extractContentText } from "@/lib/content-extractor"
import { snapshot, transaction, validTitle } from "@/lib/page-writes"
import { pageHref } from "@/lib/tree-helpers"

export const POST = editorEndpoint(async (request, _params, user) => {
  const { title, spaceId, parentId = null, template = "blank" } = await request.json()
  const name = validTitle(title)
  if (!uuidPattern.test(spaceId) || (parentId !== null && !uuidPattern.test(parentId)) ||
      !Object.hasOwn(docTemplates, template)) fail(400, "Data halaman tidak valid.")

  return transaction(async client => {
    const { rows: [space] } = await client.query("SELECT slug FROM spaces WHERE id = $1 FOR UPDATE", [spaceId])
    if (!space) fail(404, "Ruang tidak ditemukan.")
    if (parentId) {
      const parent = await client.query("SELECT 1 FROM pages WHERE space_id = $1 AND id = $2 FOR KEY SHARE", [spaceId, parentId])
      if (!parent.rowCount) fail(404, "Halaman induk tidak ditemukan.")
    }
    const base = name.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90) || "halaman"
    const blocks = templateBlocks(template).map(block => ({ ...block, id: randomUUID() }))
    let page
    for (let index = 1; !page; index++) {
      const slug = index === 1 ? base : base + "-" + index
      const result = await client.query(
        `INSERT INTO pages (space_id, parent_id, title, slug, content_json, content_text, updated_by, order_index)
         VALUES ($1,$2,$3,$4,$5,$6,$7,
           (SELECT COALESCE(MAX(order_index) + 1, 0) FROM pages WHERE space_id = $1 AND parent_id IS NOT DISTINCT FROM $2))
         ON CONFLICT (space_id, slug) DO NOTHING RETURNING *`,
        [spaceId, parentId, name, slug, JSON.stringify(blocks), extractContentText(blocks), user.id],
      )
      page = result.rows[0]
    }
    await snapshot(client, page, user.id)
    return { href: pageHref(space.slug, page.slug) }
  })
})
