import { searchPages } from "@/lib/documents"
import { searchCatalog } from "@/lib/api-catalog-store"
import { database, getSession } from "@/lib/session"

export async function GET(request) {
  const query = request.nextUrl.searchParams.get("q")?.trim()
  const headers = { "Cache-Control": "private, no-store" }
  if (!query || query.length > 200) return Response.json([], { headers })
  const session = await getSession()
  const [pages,endpoints] = await Promise.all([searchPages(query),searchCatalog(database(),query,session?.user)])
  return Response.json([...pages,...endpoints].slice(0,40), { headers })
}
