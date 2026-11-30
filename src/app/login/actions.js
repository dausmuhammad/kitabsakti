"use server"

import { redirect } from "next/navigation"
import { database, endSession, startSession } from "@/lib/session"
import { verifyPassword } from "@/lib/password"

const invalidCredentials = "Email atau kata sandi salah."
const dummyHash = "0".repeat(32) + ":" + "0".repeat(128)

export async function signIn(_state, formData) {
  const email = formData.get("email")
  const password = formData.get("password")
  if (typeof email !== "string" || email.length > 254 ||
      typeof password !== "string" || password.length < 1 || password.length > 256) {
    return invalidCredentials
  }

  const { rows: [user] } = await database().query(
    "SELECT id, password_hash FROM users WHERE email = $1 AND deactivated_at IS NULL",
    [email.trim().toLowerCase()],
  )
  const matches = await verifyPassword(password, user?.password_hash ?? dummyHash)
  if (!user || !matches || !(await startSession(user.id, user.password_hash))) return invalidCredentials
  redirect("/")
}

export async function signOut() {
  await endSession()
  redirect("/")
}
