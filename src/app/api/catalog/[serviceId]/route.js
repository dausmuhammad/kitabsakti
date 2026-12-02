import { editorEndpoint } from "@/lib/editor-endpoint"
import { adminFields } from "@/lib/admin-fields"
import { saveService } from "@/lib/api-catalog-store"
import { database } from "@/lib/session"

export const PATCH = editorEndpoint(async (request, { serviceId }, user) => saveService(database(), user, await adminFields(request), serviceId), { admin: true })
