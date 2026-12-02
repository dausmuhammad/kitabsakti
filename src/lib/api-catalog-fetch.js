import { lookup } from "node:dns/promises"
import { request as httpsRequest } from "node:https"
import { request as httpRequest } from "node:http"
import { BlockList, isIP } from "node:net"
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"

export function catalogError(status, message) {
  return Object.assign(new Error(message), { status })
}

function allowedLocalSource(url) {
  const origins = (process.env.API_CATALOG_ALLOWED_LOCAL_ORIGINS ?? "").split(",").map(origin => origin.trim()).filter(Boolean)
  return process.env.NODE_ENV === "development" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && origins.includes(url.origin)
}

function loopback(address) {
  return address === "::1" || /^127\./.test(address) || /^::ffff:127\./i.test(address)
}

function hostMatches(hostname, pattern) {
  if (!pattern.includes("*")) return hostname === pattern
  if (!pattern.startsWith("*.")) return false
  const suffix = pattern.slice(2)
  const validLabel = label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)
  if (!suffix.includes(".") || isIP(suffix) || !suffix.split(".").every(validLabel)) return false
  return hostname.endsWith("." + suffix) && hostname.split(".").every(validLabel)
}

export function sourceUrl(value) {
  let url
  try { url = new URL(value) } catch { throw catalogError(400, "URL OpenAPI tidak valid.") }
  const allowed = (process.env.API_CATALOG_ALLOWED_HOSTS ?? "").split(",").map(host => host.trim().toLowerCase()).filter(Boolean)
  if (!allowed.some(pattern => hostMatches(url.hostname.toLowerCase(), pattern)) && !allowedLocalSource(url)) throw catalogError(400, "Host sumber belum diizinkan. Tambahkan hostname atau pola *.domain ke API_CATALOG_ALLOWED_HOSTS di server. Untuk localhost development, atur origin beserta port di API_CATALOG_ALLOWED_LOCAL_ORIGINS.")
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.hash || url.search || value.length > 2000) {
    throw catalogError(400, "Gunakan URL HTTP/HTTPS tanpa kredensial, query string, atau fragment.")
  }
  return url
}

const denied = new BlockList()
for (const [address, prefix, family] of [["0.0.0.0",8,"ipv4"],["127.0.0.0",8,"ipv4"],["169.254.0.0",16,"ipv4"],["224.0.0.0",4,"ipv4"],["240.0.0.0",4,"ipv4"],["::",96,"ipv6"],["fe80::",10,"ipv6"],["ff00::",8,"ipv6"]]) denied.addSubnet(address, prefix, family)

export async function fetchOpenApi(service) {
  const url = sourceUrl(service.source_url)
  let addresses
  try { addresses = await lookup(url.hostname.replace(/^\[|\]$/g, ""), { all: true }) } catch { throw catalogError(502, "Hostname sumber tidak dapat ditemukan.") }
  const local = allowedLocalSource(url)
  if (!addresses.length || addresses.some(item => !isIP(item.address) || (local ? !loopback(item.address) : denied.check(item.address, item.family === 6 ? "ipv6" : "ipv4")))) {
    throw catalogError(400, "Alamat loopback, link-local, dan metadata tidak boleh menjadi sumber.")
  }
  const selected = (local && addresses.find(item => item.family === 4)) || addresses[0]
  const headers = { Accept: "application/json", "Accept-Encoding": "identity" }
  if (service.auth_type !== "none") {
    if (url.protocol !== "https:") throw catalogError(400, "Sumber dengan kredensial harus menggunakan HTTPS.")
    const secret = decryptSecret(service.auth_secret)
    headers[service.auth_type === "bearer" ? "Authorization" : service.auth_header] = service.auth_type === "bearer" ? "Bearer " + secret : secret
  }
  return new Promise((resolve, reject) => {
    const request = (url.protocol === "https:" ? httpsRequest : httpRequest)(url, {
      method: "GET", headers,
      lookup: (_host, options, callback) => options.all ? callback(null, [selected]) : callback(null, selected.address, selected.family),
    }, response => {
      if (response.statusCode !== 200) { response.resume(); reject(catalogError(502, "Sumber OpenAPI mengembalikan HTTP " + response.statusCode + ". Redirect tidak diikuti.")); return }
      const chunks = []
      let size = 0
      response.on("data", chunk => {
        size += chunk.length
        if (size > 2 * 1024 * 1024) { request.destroy(catalogError(400, "Spesifikasi melebihi batas 2 MB.")); return }
        chunks.push(chunk)
      })
      response.on("error", () => reject(catalogError(502, "Pembacaan spesifikasi gagal.")))
      response.on("end", () => {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))) } catch { reject(catalogError(400, "Sumber harus mengembalikan dokumen OpenAPI JSON yang valid.")) }
      })
    })
    const timeout = setTimeout(() => request.destroy(catalogError(504, "Sumber tidak merespons dalam 15 detik.")), 15000)
    request.on("close", () => clearTimeout(timeout))
    request.on("error", error => reject(error.status ? error : catalogError(502, "Koneksi ke sumber OpenAPI gagal.")))
    request.end()
  })
}

function key() {
  const hex = process.env.API_CATALOG_ENCRYPTION_KEY ?? ""
  if (!/^[a-f0-9]{64}$/i.test(hex)) throw catalogError(400, "Atur API_CATALOG_ENCRYPTION_KEY berupa 64 karakter hex di server untuk autentikasi sumber.")
  return Buffer.from(hex, "hex")
}

export function encryptSecret(value) {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", key(), iv)
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()])
  return [iv, cipher.getAuthTag(), encrypted].map(part => part.toString("base64")).join(".")
}

export function decryptSecret(value) {
  try {
    const [iv, tag, data] = value.split(".").map(part => Buffer.from(part, "base64"))
    const decipher = createDecipheriv("aes-256-gcm", key(), iv)
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8")
  } catch { throw catalogError(400, "Kredensial sumber tidak dapat dibaca. Simpan ulang kredensial sumber.") }
}
