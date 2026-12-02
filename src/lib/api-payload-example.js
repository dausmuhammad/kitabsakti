export function schemaExample(schema, { response = false } = {}, depth = 0) {
  if (!schema || depth > 20) return null
  for (const key of ["example", "default", "const"]) if (Object.hasOwn(schema, key)) return schema[key]
  if (schema.examples?.length) return schema.examples[0]
  if (schema.enum?.length) return schema.enum[0]
  const next = value => schemaExample(value, { response }, depth + 1)
  if (schema.oneOf || schema.anyOf) return next((schema.oneOf || schema.anyOf)[0])
  if (schema.allOf) return Object.assign({}, ...schema.allOf.map(next).filter(value => value && typeof value === "object"))
  const type = Array.isArray(schema.type) ? schema.type.find(value => value !== "null") : schema.type
  if (type === "object" || schema.properties) return Object.fromEntries(Object.entries(schema.properties ?? {}).filter(([, value]) => !(response ? value.writeOnly : value.readOnly)).map(([key, value]) => [key, next(value)]))
  if (type === "array") return [next(schema.items)]
  if (type === "integer") return schema.minimum ?? 0
  if (type === "number") return schema.minimum ?? 0.1
  if (type === "boolean") return true
  if (type === "null" || schema.$ref) return null
  return "string"
}

export function mediaExample(media, options) {
  if (Object.hasOwn(media, "example")) return media.example
  const example = Object.values(media.examples ?? {}).find(value => Object.hasOwn(value, "value"))
  if (example) return example.value
  return schemaExample(media.schema, options)
}
