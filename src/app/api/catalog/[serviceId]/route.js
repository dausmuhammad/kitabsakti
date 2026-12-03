import { editorEndpoint } from "@/lib/editor-endpoint"
import { adminFields } from "@/lib/admin-fields"
import { saveService, deleteService } from "@/lib/api-catalog-store"
import { database } from "@/lib/session"

export const PATCH = editorEndpoint(async (request, { serviceId }, user) => saveService(database(), user, await adminFields(request), serviceId), { admin: true })
export const DELETE = editorEndpoint(async (request, { serviceId }, user) => deleteService(database(), user, serviceId, await adminFields(request)), { admin: true })
