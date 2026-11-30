import { randomBytes, scrypt, timingSafeEqual } from "node:crypto"
import { promisify } from "node:util"

const deriveKey = promisify(scrypt)

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex")
  const key = await deriveKey(password, salt, 64)
  return salt + ":" + key.toString("hex")
}

export async function verifyPassword(password, hash) {
  if (!/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash)) return false
  const [salt, encodedKey] = hash.split(":")
  const key = await deriveKey(password, salt, 64)
  return timingSafeEqual(key, Buffer.from(encodedKey, "hex"))
}
