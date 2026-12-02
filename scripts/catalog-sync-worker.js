import { setTimeout } from "node:timers/promises"
import { createPool } from "../src/lib/db.js"
import { prepareSync, applySync } from "../src/lib/api-catalog-store.js"

const pool = createPool()
let stopped = false
process.on("SIGINT", () => { stopped = true })
process.on("SIGTERM", () => { stopped = true })

// Lease a due service before fetching so multiple workers do not run it together.
async function tick() {
  const { rows: [admin] } = await pool.query("SELECT id,role FROM users WHERE role='admin' AND deactivated_at IS NULL ORDER BY created_at LIMIT 1")
  if (!admin) return
  for (let count = 0; count < 20 && !stopped; count++) {
    const { rows: [service] } = await pool.query(`UPDATE api_services SET next_sync_at=now()+make_interval(mins=>interval_minutes)
      WHERE id=(SELECT id FROM api_services WHERE interval_minutes>0 AND source_url IS NOT NULL AND next_sync_at<=now()
        ORDER BY next_sync_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING id`)
    if (!service) break
    try {
      const review = await prepareSync(pool,service.id,admin)
      if (review.changes.some(change => change.kind === "conflict")) console.log("Katalog memerlukan tinjauan konflik:",service.id)
      else { await applySync(pool,service.id,review.id,{},admin); console.log("Katalog tersinkron:",service.id) }
    } catch(error) { console.error("Sinkronisasi katalog gagal:",service.id,error.status ? error.message : "Kesalahan internal") }
  }
}

try {
  do {
    await tick()
    if (process.argv.includes("--once")) break
    for (let second=0;second<60 && !stopped;second++) await setTimeout(1000)
  } while(!stopped)
} finally { await pool.end() }
