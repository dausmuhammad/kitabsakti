import "server-only"
import { assertCanEdit, assertIsAdmin } from "./auth-guard"
import { getSession } from "./session"

export const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}

export function editorEndpoint(handler, { admin = false } = {}) {
  return async (request, context) => {
    const headers = { "Cache-Control": "private, no-store" }
    try {
      const origin = request.headers.get("origin")
      if (request.method !== "GET" && origin && new URL(origin).host !== request.headers.get("host")) {
        fail(403, "Permintaan ditolak.")
      }
      const session = await getSession()
      if (admin) assertIsAdmin(session)
      else assertCanEdit(session)
      const data = await handler(request, await context.params, session.user)
      return Response.json(data, { headers })
    } catch (error) {
      const status = error.status ?? (error instanceof SyntaxError ? 400 : 500)
      if (status === 500) console.error(error)
      return Response.json({ error: status === 500 ? "Permintaan belum berhasil. Silakan coba lagi." : error.message }, { status, headers })
    }
  }
}
