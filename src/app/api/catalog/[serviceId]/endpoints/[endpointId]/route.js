import { editorEndpoint } from "@/lib/editor-endpoint"
import { adminFields } from "@/lib/admin-fields"
import { saveEndpoint, deleteEndpoint } from "@/lib/api-catalog-store"
import { database } from "@/lib/session"

export const PATCH = editorEndpoint(async (request, { serviceId, endpointId }, user) => saveEndpoint(database(), user, serviceId, await adminFields(request), endpointId))
export const DELETE = editorEndpoint(async (request, { serviceId, endpointId }, user) => deleteEndpoint(database(), user, serviceId, endpointId, await adminFields(request)))
