import { searchPages } from "@/lib/documents"

export async function GET(request) {
  const query = request.nextUrl.searchParams.get("q")?.trim()
  const headers = { "Cache-Control": "private, no-store" }
  if (!query || query.length > 200) return Response.json([], { headers })
  return Response.json(await searchPages(query), { headers })
}
