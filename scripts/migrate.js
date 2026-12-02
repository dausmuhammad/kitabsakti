import { readFile } from "node:fs/promises"
import { createPool } from "../src/lib/db.js"

const pool = createPool()
const client = await pool.connect()
try {
  await client.query("BEGIN")
  await client.query(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"))
  await client.query(await readFile(new URL("../db/api-catalog.sql", import.meta.url), "utf8"))
  await client.query("COMMIT")
  console.log("Skema database siap.")
} catch (error) {
  await client.query("ROLLBACK")
  throw error
} finally {
  client.release()
  await pool.end()
}
