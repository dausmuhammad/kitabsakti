import { editorEndpoint } from "@/lib/editor-endpoint"
import { adminFields } from "@/lib/admin-fields"
import { saveEndpoint } from "@/lib/api-catalog-store"
import { database } from "@/lib/session"

export const POST = editorEndpoint(async (request, { serviceId }, user) => saveEndpoint(database(), user, serviceId, await adminFields(request)))
