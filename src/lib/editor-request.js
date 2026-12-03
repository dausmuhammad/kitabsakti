export async function editorRequest(url, { method = "GET", body } = {}) {
  const json = body !== undefined && !(body instanceof FormData)
  const response = await fetch(url, {
    method,
    headers: json ? { "Content-Type": "application/json" } : undefined,
    body: json ? JSON.stringify(body) : body,
    cache: "no-store",
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error ?? "Permintaan belum berhasil. Silakan coba lagi.")
  return data
}
