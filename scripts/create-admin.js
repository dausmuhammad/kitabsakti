import { createPool } from "../src/lib/db.js"
import { hashPassword } from "../src/lib/password.js"

const [name, rawEmail] = process.argv.slice(2)
const email = rawEmail?.trim().toLowerCase()
const password = process.env.KITABSAKTI_ADMIN_PASSWORD
if (!name?.trim() || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !password || password.length < 12 || password.length > 256) {
  throw new Error("Sertakan nama, email valid, dan KITABSAKTI_ADMIN_PASSWORD sepanjang 12–256 karakter.")
}

const pool = createPool()
const client = await pool.connect()
try {
  const passwordHash = await hashPassword(password)
  await client.query("BEGIN")
  await client.query("LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE")
  const existingAdmin = await client.query("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1")
  if (existingAdmin.rowCount) throw new Error("Admin pertama sudah ada.")
  await client.query(
    "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')",
    [name.trim(), email, passwordHash],
  )
  await client.query("COMMIT")
  console.log("Admin pertama berhasil dibuat.")
} catch (error) {
  await client.query("ROLLBACK")
  throw error
} finally {
  client.release()
  await pool.end()
}
