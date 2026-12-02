import { editorEndpoint } from "@/lib/editor-endpoint"
import { adminFields } from "@/lib/admin-fields"
import { prepareSync, applySync, reviewSync } from "@/lib/api-catalog-store"
import { database } from "@/lib/session"

export const POST = editorEndpoint(async (_request, { serviceId }, user) => prepareSync(database(), serviceId, user), { admin: true })
export const GET = editorEndpoint(async (request, { serviceId }, user) => reviewSync(database(), serviceId, request.nextUrl.searchParams.get("runId"), user), { admin: true })
export const PATCH = editorEndpoint(async (request, { serviceId }, user) => {
  const { runId, choices } = await adminFields(request)
  return applySync(database(), serviceId, runId, choices, user)
}, { admin: true })
