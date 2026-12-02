import { editorEndpoint } from "@/lib/editor-endpoint"
import { adminFields } from "@/lib/admin-fields"
import { saveService } from "@/lib/api-catalog-store"
import { database } from "@/lib/session"

export const POST = editorEndpoint(async (request, _params, user) => saveService(database(), user, await adminFields(request)), { admin: true })
