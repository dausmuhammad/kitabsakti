import converter from "swagger2openapi"
import { parseOpenApi } from "./api-catalog-spec.js"

function invalid(message) {
  throw Object.assign(new Error(message), { status: 400 })
}

// The converter never retrieves references. Source fetching remains in the guarded fetcher.
export async function parseCatalogSpec(spec) {
  if (spec?.swagger !== "2.0") return parseOpenApi(spec)
  let nodes = 0
  function check(value, depth = 0) {
    if (++nodes > 100000 || depth > 40) invalid("Spesifikasi Swagger terlalu kompleks.")
    if (!value || typeof value !== "object") return
    if (Object.hasOwn(value, "$ref") && (typeof value.$ref !== "string" || !value.$ref.startsWith("#/"))) {
      invalid("Referensi eksternal belum didukung. Gunakan spesifikasi Swagger yang sudah dibundel.")
    }
    for (const item of Object.values(value)) check(item, depth + 1)
  }
  check(spec)
  if (!spec.info || typeof spec.info.title !== "string" || typeof spec.info.version !== "string" || !spec.paths || typeof spec.paths !== "object" || Array.isArray(spec.paths)) {
    invalid("Spesifikasi Swagger harus memiliki info.title, info.version, dan paths.")
  }
  let normalized
  try {
    const input = structuredClone(spec)
    function markParameter(parameter) {
      if (!parameter || !["query", "path", "header", "formData"].includes(parameter.in) || parameter.type) return
      parameter["x-kitabsakti-type-unspecified"] = true
      const note = "Tipe tidak ditentukan pada sumber Swagger; konversi menggunakan fallback string."
      parameter.description = typeof parameter.description === "string" ? parameter.description + " " + note : note
    }
    function markParameters(value) {
      if (!value || typeof value !== "object") return
      if (Array.isArray(value.parameters)) value.parameters.forEach(markParameter)
      for (const item of Object.values(value)) markParameters(item)
    }
    Object.values(input.parameters ?? {}).forEach(markParameter)
    markParameters(input)
    const result = await converter.convertObj(input, { resolve: false, patch: true, warnOnly: false })
    normalized = result.openapi
  } catch {
    invalid("Spesifikasi Swagger 2.0 tidak dapat dikonversi. Periksa struktur parameter, schema, dan response pada sumber.")
  }
  return parseOpenApi(normalized)
}
