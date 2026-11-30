import { database, getSession } from "@/lib/session"
import { canEditDocs } from "@/lib/auth-guard"
import { visiblePages } from "@/lib/documents"
import { editorEndpoint, fail, uuidPattern } from "@/lib/editor-endpoint"

const maxSize = 5 * 1024 * 1024
const matches = {
  "image/png": bytes => bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")),
  "image/jpeg": bytes => bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex")),
  "image/gif": bytes => ["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6)),
  "image/webp": bytes => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
}

export const POST = editorEndpoint(async request => {
  if (Number(request.headers.get("content-length")) > maxSize + 16_384) fail(413, "Ukuran gambar maksimum 5 MB.")
  const form = await request.formData()
  const file = form.get("file")
  const pageId = form.get("pageId")
  if (!uuidPattern.test(pageId) || !(file instanceof File) || !Object.hasOwn(matches, file.type)) {
    fail(400, "Pilih gambar PNG, JPEG, GIF, atau WebP.")
  }
  if (file.size > maxSize) fail(413, "Ukuran gambar maksimum 5 MB.")
  const bytes = Buffer.from(await file.arrayBuffer())
  if (!matches[file.type](bytes)) fail(400, "Format gambar tidak valid.")
  const { rows: [image] } = await database().query(
    `INSERT INTO page_images (page_id, media_type, data)
     SELECT id, $2, $3 FROM pages WHERE id = $1 RETURNING id`,
    [pageId, file.type, bytes],
  )
  if (!image) fail(404, "Halaman tidak ditemukan.")
  return { url: "/api/upload?id=" + image.id }
})

export async function GET(request) {
  const id = request.nextUrl.searchParams.get("id")
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" }
  if (!uuidPattern.test(id)) return new Response(null, { status: 404, headers })
  const canEdit = canEditDocs(await getSession())
  const { rows: [image] } = await database().query(
    visiblePages + `
    SELECT i.media_type, i.data FROM page_images i
    JOIN visible_pages v ON v.id = i.page_id JOIN pages p ON p.id = v.id
    WHERE i.id = $2 AND ($1::boolean OR jsonb_path_exists(
      p.content_json, 'lax $.**.props.url ? (@ == $url)', jsonb_build_object('url', $3::text)
    ))`,
    [canEdit, id, "/api/upload?id=" + id],
  )
  if (!image) return new Response(null, { status: 404, headers })
  return new Response(image.data, { headers: { ...headers, "Content-Type": image.media_type } })
}
