export const catalogMethods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS", "TRACE"]

function invalid(message) {
  throw Object.assign(new Error(message), { status: 400 })
}

function object(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export function operationKey(method, path) {
  return method.toUpperCase() + " " + path
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical)
  if (!object(value)) return value
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]))
}

export function sameDefinition(left, right) {
  return JSON.stringify(canonical(left)) === JSON.stringify(canonical(right))
}

export function parseOpenApi(spec) {
  if (!object(spec) || !/^3\.(0|1)\.\d+$/.test(spec.openapi ?? "")) {
    invalid("Spesifikasi harus menggunakan OpenAPI 3.0 atau 3.1.")
  }
  if (!object(spec.info) || typeof spec.info.title !== "string" || typeof spec.info.version !== "string" || !object(spec.paths)) {
    invalid("Spesifikasi harus memiliki info.title, info.version, dan paths.")
  }
  let nodes = 0
  function expand(value, seen = new Set(), depth = 0) {
    if (++nodes > 100000 || depth > 40) invalid("Spesifikasi terlalu kompleks.")
    if (Array.isArray(value)) return value.map(item => expand(item, seen, depth + 1))
    if (!object(value)) return value
    if (value.$ref) {
      if (typeof value.$ref !== "string" || !value.$ref.startsWith("#/")) invalid("Referensi eksternal belum didukung. Gunakan spesifikasi yang sudah dibundel.")
      if (seen.has(value.$ref)) return { $ref: value.$ref }
      return expand({ ...resolve(value), ...Object.fromEntries(Object.entries(value).filter(([key]) => key !== "$ref")) }, new Set([...seen, value.$ref]), depth + 1)
    }
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, expand(item, seen, depth + 1)]))
  }
  function resolve(value, seen = new Set()) {
    if (!object(value) || !value.$ref) return value
    if (typeof value.$ref !== "string" || !value.$ref.startsWith("#/")) invalid("Referensi eksternal belum didukung. Gunakan spesifikasi yang sudah dibundel.")
    if (seen.has(value.$ref)) invalid("Referensi komponen melingkar pada objek operasi.")
    seen.add(value.$ref)
    const target = value.$ref.slice(2).split("/").map(part => part.replace(/~1/g, "/").replace(/~0/g, "~"))
      .reduce((current, key) => object(current) && Object.hasOwn(current, key) ? current[key] : undefined, spec)
    if (!object(target)) invalid("Referensi komponen tidak ditemukan: " + value.$ref)
    return resolve(target, seen)
  }
  const endpoints = []
  for (const [path, entry] of Object.entries(spec.paths)) {
    if (path.startsWith("x-")) continue
    if (!path.startsWith("/") || !object(entry)) invalid("Path endpoint tidak valid.")
    const item = resolve(entry)
    for (const method of catalogMethods) {
      const operation = item[method.toLowerCase()]
      if (operation === undefined) continue
      if (!object(operation) || !object(operation.responses) || !Object.keys(operation.responses).length) invalid("Operasi harus memiliki responses: " + operationKey(method, path))
      if ((item.parameters !== undefined && !Array.isArray(item.parameters)) || (operation.parameters !== undefined && !Array.isArray(operation.parameters))) invalid("Parameters harus berupa array.")
      if (operation.summary !== undefined && typeof operation.summary !== "string") invalid("Summary harus berupa teks.")
      if (operation.operationId !== undefined && typeof operation.operationId !== "string") invalid("Operation ID harus berupa teks.")
      if (operation.description !== undefined && typeof operation.description !== "string") invalid("Description harus berupa teks.")
      if ((operation.security !== undefined && !Array.isArray(operation.security)) || (spec.security !== undefined && !Array.isArray(spec.security))) invalid("Security harus berupa array.")
      for (const [status, response] of Object.entries(operation.responses)) {
        if (status.startsWith("x-")) continue
        const resolved = resolve(response)
        if (!/^(default|[1-5](?:[0-9]{2}|XX))$/.test(status) || !object(resolved) || typeof resolved.description !== "string") invalid("Response harus memiliki kode status dan deskripsi teks.")
      }
      const parameters = new Map()
      for (const parameter of [...(item.parameters ?? []), ...(operation.parameters ?? [])]) {
        const resolved = resolve(parameter)
        if (!object(resolved) || typeof resolved.name !== "string" || !["path", "query", "header", "cookie"].includes(resolved.in)) invalid("Parameter operasi tidak valid.")
        if (resolved.description !== undefined && typeof resolved.description !== "string") invalid("Deskripsi parameter harus berupa teks.")
        parameters.set(resolved.in + ":" + resolved.name, resolved)
      }
      endpoints.push({
        key: operationKey(method, path), method, path,
        title: operation.summary || operation.operationId || operationKey(method, path),
        tags: Array.isArray(operation.tags) ? operation.tags.filter(tag => typeof tag === "string") : [],
        definition: expand({
          ...operation, parameters: [...parameters.values()],
          ...(operation.requestBody ? { requestBody: resolve(operation.requestBody) } : {}),
          responses: Object.fromEntries(Object.entries(operation.responses).map(([status, response]) => [status, resolve(response)])),
          security: operation.security ?? spec.security ?? [],
          securitySchemes: spec.components?.securitySchemes ?? {},
          servers: operation.servers ?? item.servers ?? spec.servers ?? [],
        }),
      })
    }
  }
  return endpoints
}

// Definitions are synchronized separately from notes and manual content.
export function planCatalogSync(existing, incoming) {
  const stored = new Map(existing.map(endpoint => [operationKey(endpoint.method, endpoint.path), endpoint]))
  const current = new Set(incoming.map(endpoint => endpoint.key))
  const changes = incoming.map(endpoint => {
    const previous = stored.get(endpoint.key)
    const kind = !previous ? "added" : previous.source === "manual" ? "conflict" :
      previous.missing || !sameDefinition(previous.definition, endpoint.definition) ? "updated" : "unchanged"
    return { key: endpoint.key, kind, incoming: endpoint, previous: previous ?? null }
  })
  for (const endpoint of existing) {
    const key = operationKey(endpoint.method, endpoint.path)
    if (endpoint.source === "openapi" && !endpoint.missing && !current.has(key)) {
      changes.push({ key, kind: "missing", previous: endpoint, incoming: null })
    }
  }
  return changes
}
