import { database } from "@/lib/session"
import { editorEndpoint, fail, uuidPattern } from "@/lib/editor-endpoint"
import { checkPageId, lockPage, snapshot, transaction, updatePage } from "@/lib/page-writes"

export const GET = editorEndpoint(async (_request, { pageId }) => {
  checkPageId(pageId)
  if (!(await database().query("SELECT 1 FROM pages WHERE id = $1", [pageId])).rowCount) fail(404, "Halaman tidak ditemukan.")
  const { rows } = await database().query(
    `SELECT r.id, r.title, r.created_at, u.name AS saved_by FROM page_revisions r
     JOIN users u ON r.saved_by = u.id WHERE r.page_id = $1 ORDER BY r.created_at DESC, r.id DESC`,
    [pageId],
  )
  return rows
})

export const POST = editorEndpoint(async (request, { pageId }, user) => {
  const { revisionId, version } = await request.json()
  if (!uuidPattern.test(revisionId)) fail(404, "Revisi tidak ditemukan.")
  return transaction(async client => {
    const page = await lockPage(client, pageId, version)
    const { rows: [revision] } = await client.query(
      "SELECT title, content_json FROM page_revisions WHERE page_id = $1 AND id = $2", [page.id, revisionId],
    )
    if (!revision) fail(404, "Revisi tidak ditemukan.")
    await snapshot(client, page, user.id)
    const result = await updatePage(client, page, { title: revision.title, blocks: revision.content_json, status: page.status }, user.id)
    await snapshot(client, { ...page, ...revision }, user.id)
    return { ...result, title: revision.title, blocks: revision.content_json }
  })
})
