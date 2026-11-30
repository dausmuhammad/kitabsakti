import { editorEndpoint, fail } from "@/lib/editor-endpoint"
import { checkBlocks, lockPage, snapshot, transaction, updatePage, validTitle } from "@/lib/page-writes"
import { spaceHref } from "@/lib/tree-helpers"

export const PATCH = editorEndpoint(async (request, { pageId }, user) => {
  const body = await request.text()
  if (Buffer.byteLength(body) > 2_000_000) fail(413, "Konten halaman terlalu besar.")
  const { version, title, blocks, status } = JSON.parse(body)
  if (blocks !== undefined) checkBlocks(blocks)
  if (status !== undefined && status !== "draft" && status !== "published") fail(400, "Status tidak valid.")

  return transaction(async client => {
    const page = await lockPage(client, pageId, version)
    const values = { title: title === undefined ? page.title : validTitle(title), blocks: blocks ?? page.content_json, status: status ?? page.status }
    const result = await updatePage(client, page, values, user.id)
    const recent = await client.query(
      "SELECT 1 FROM page_revisions WHERE page_id = $1 AND created_at > now() - interval '10 minutes' LIMIT 1", [page.id],
    )
    if (!recent.rowCount || values.status !== page.status) {
      await snapshot(client, { ...page, title: values.title, content_json: values.blocks }, user.id)
    }
    return { ...result, status: values.status }
  })
})

export const DELETE = editorEndpoint(async (request, { pageId }) => {
  const { version } = await request.json()
  return transaction(async client => {
    const page = await lockPage(client, pageId, version)
    const { rowCount } = await client.query("SELECT 1 FROM pages WHERE parent_id = $1 LIMIT 1", [page.id])
    if (rowCount) fail(409, "Hapus subhalaman terlebih dahulu.")
    const { rows: [space] } = await client.query("SELECT slug FROM spaces WHERE id = $1", [page.space_id])
    await client.query("DELETE FROM page_revisions WHERE page_id = $1", [page.id])
    await client.query("DELETE FROM pages WHERE id = $1", [page.id])
    return { href: spaceHref(space.slug) }
  })
}, { admin: true })
