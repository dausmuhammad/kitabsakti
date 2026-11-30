import { editorEndpoint, fail } from "@/lib/editor-endpoint"
import { adminFields, requiredText } from "@/lib/admin-fields"
import { database } from "@/lib/session"
import { hashPassword, verifyPassword } from "@/lib/password"
import { transaction } from "@/lib/page-writes"

export const PATCH = editorEndpoint(async (request, _params, user) => {
  const body = await adminFields(request)
  if (body.action === "name") {
    const name = requiredText(body.name, "Nama", 80)
    const { rowCount } = await database().query(
      "UPDATE users SET name = $2 WHERE id = $1 AND deactivated_at IS NULL", [user.id, name],
    )
    if (!rowCount) fail(403, "Akun tidak aktif.")
    return { name }
  }

  if (body.action !== "password") fail(400, "Perubahan akun tidak valid.")
  const { currentPassword, newPassword } = body
  if (typeof currentPassword !== "string" || !currentPassword || currentPassword.length > 256 ||
      typeof newPassword !== "string" || newPassword.length < 12 || newPassword.length > 256) {
    fail(400, "Isi kata sandi saat ini dan kata sandi baru sepanjang 12–256 karakter.")
  }
  if (currentPassword === newPassword) fail(400, "Kata sandi baru harus berbeda.")

  const { rows: [account] } = await database().query(
    "SELECT password_hash FROM users WHERE id = $1 AND deactivated_at IS NULL", [user.id],
  )
  if (!account || !(await verifyPassword(currentPassword, account.password_hash))) {
    fail(400, "Kata sandi saat ini salah.")
  }
  const passwordHash = await hashPassword(newPassword)

  return transaction(async client => {
    const result = await client.query(
      `UPDATE users SET password_hash = $2
       WHERE id = $1 AND password_hash = $3 AND deactivated_at IS NULL`,
      [user.id, passwordHash, account.password_hash],
    )
    if (!result.rowCount) fail(409, "Akun sudah berubah. Coba lagi.")
    await client.query("DELETE FROM sessions WHERE user_id = $1", [user.id])
    return { ok: true }
  })
})
