import "server-only"
import { fail } from "./editor-endpoint"

export function requiredText(value, label, max) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max || value.includes("\0")) {
    fail(400, label + " harus berisi 1–" + max + " karakter.")
  }
  return value.trim()
}

export function optionalText(value, label, max) {
  if (value === undefined || value === null || value === "") return null
  return requiredText(value, label, max)
}

export async function adminFields(request) {
  const body = await request.json()
  if (!body || typeof body !== "object" || Array.isArray(body)) fail(400, "Data tidak valid.")
  return body
}

export const roles = ["admin", "editor"]
