import "server-only"
import { createHash, randomBytes } from "node:crypto"
import { cookies } from "next/headers"
import { createPool } from "./db"

const cookieName = "kitabsakti_session"
const sessionLifetime = 60 * 60 * 24 * 7
let pool

export function database() {
  pool ??= createPool()
  return pool
}

function digest(token) {
  return createHash("sha256").update(token).digest("hex")
}

export async function getSession() {
  const token = (await cookies()).get(cookieName)?.value
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null
  const result = await database().query(
    `SELECT u.id, u.name, u.email, u.role
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND u.deactivated_at IS NULL`,
    [digest(token)],
  )
  return result.rows[0] ? { user: result.rows[0] } : null
}

export async function startSession(userId, passwordHash) {
  const cookieStore = await cookies()
  const previousToken = cookieStore.get(cookieName)?.value
  const token = randomBytes(32).toString("hex")
  const result = await database().query(
    `WITH eligible AS MATERIALIZED (
       SELECT id FROM users WHERE id = $4 AND password_hash = $5 AND deactivated_at IS NULL FOR SHARE
     ), removed AS (
       DELETE FROM sessions WHERE (token_hash = $1 OR expires_at <= now())
       AND EXISTS (SELECT 1 FROM eligible)
     )
     INSERT INTO sessions (token_hash, user_id, expires_at)
     SELECT $2, id, now() + make_interval(secs => $3) FROM eligible`,
    [previousToken ? digest(previousToken) : null, digest(token), sessionLifetime, userId, passwordHash],
  )
  if (result.rowCount !== 1) return false
  cookieStore.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionLifetime,
  })
  return true
}

export async function endSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get(cookieName)?.value
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    await database().query("DELETE FROM sessions WHERE token_hash = $1", [digest(token)])
  }
  cookieStore.delete(cookieName)
}
