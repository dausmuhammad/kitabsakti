export function fieldError({ value = "", required, label, type, minLength, maxLength, pattern, patternMessage, json, matches }) {
  const text = String(value)
  if (!text.trim()) return required ? (label ? `${label} wajib diisi.` : "Wajib diisi.") : ""
  if (minLength > 0 && text.length < minLength) return `Minimal ${minLength} karakter.`
  if (maxLength > 0 && text.length > maxLength) return `Maksimal ${maxLength} karakter.`
  if (type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return "Masukkan alamat email yang valid."
  if (type === "url") {
    try { if (!["http:", "https:"].includes(new URL(text).protocol)) return "Gunakan URL HTTP atau HTTPS." }
    catch { return "Masukkan URL lengkap, misalnya https://api.example.com/v3/api-docs." }
  }
  if (pattern && !new RegExp(`^(?:${pattern})$`).test(text)) return patternMessage || "Format tidak sesuai. Periksa petunjuk isian."
  if (matches !== undefined && text !== matches) return "Konfirmasi kata sandi tidak sama dengan kata sandi baru."
  if (json) {
    try {
      const parsed = JSON.parse(text)
      if (json === "array" && !Array.isArray(parsed)) return "Masukkan daftar parameter dalam format JSON array, misalnya []."
      if (json === "object" && (!parsed || typeof parsed !== "object" || Array.isArray(parsed))) return "Masukkan response dalam format JSON object, misalnya {}."
    } catch { return "JSON tidak valid. Periksa tanda kutip, koma, dan kurung." }
  }
  return ""
}
