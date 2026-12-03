import test from "node:test"
import assert from "node:assert/strict"
import { randomBytes, createHash } from "node:crypto"
import { createPool } from "../src/lib/db.js"

test("HTTP: authenticated writes, CSRF, public/internal rendering and note privacy", {skip:!process.env.CATALOG_TEST_BASE_URL || !process.env.DATABASE_URL}, async () => {
  const base = new URL(process.env.CATALOG_TEST_BASE_URL)
  assert.ok(["localhost","127.0.0.1"].includes(base.hostname),"HTTP checks only target a local server")
  const pool = createPool()
  const token = randomBytes(32).toString("hex")
  const tokenHash = createHash("sha256").update(token).digest("hex")
  let serviceId
  try {
    const {rows:[admin]} = await pool.query("SELECT id FROM users WHERE role='admin' AND deactivated_at IS NULL ORDER BY created_at LIMIT 1")
    assert.ok(admin,"An active admin is needed for local HTTP verification")
    await pool.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '5 minutes')",[tokenHash,admin.id])
    async function request(path,method,body,authenticated=true,origin=base.origin) {
      return fetch(new URL(path,base),{method,headers:{"Content-Type":"application/json",Origin:origin,...(authenticated ? {Cookie:"kitabsakti_session="+token} : {})},body:JSON.stringify(body)})
    }
    assert.equal((await request('/api/catalog','POST',{},false)).status,401)
    assert.equal((await request('/api/catalog','POST',{},true,'https://untrusted.example')).status,403)
    const created = await request('/api/catalog','POST',{name:'[Verification] API Catalog',team_code:'BAS',description:'Temporary HTTP verification data',visibility:'internal',interval_minutes:0})
    assert.equal(created.status,200)
    const service = await created.json()
    serviceId = service.id
    assert.equal((await fetch(new URL('/api-catalog/'+serviceId,base))).status,404)
    const added = await request(`/api/catalog/${serviceId}/endpoints`,'POST',{revision:service.revision,method:'GET',path:'/verification',title:'Verification endpoint',tags:['Verification'],definition:{summary:'Verification',responses:{200:{description:'OK',content:{'application/json':{example:{ok:true}}}}}}})
    assert.equal(added.status,200)
    const endpoint = await added.json()
    const {rows:[current]} = await pool.query('SELECT revision FROM api_services WHERE id=$1',[serviceId])
    assert.equal((await request(`/api/catalog/${serviceId}/endpoints/${endpoint.id}`,'PATCH',{revision:current.revision,action:'notes',notes:'CATALOG_PRIVATE_NOTE_VERIFICATION'})).status,200)
    const {rows:[latest]} = await pool.query('SELECT revision FROM api_services WHERE id=$1',[serviceId])
    assert.equal((await request(`/api/catalog/${serviceId}`,'PATCH',{revision:latest.revision,name:service.name,visibility:'public',interval_minutes:0})).status,200)
    const publicPage = await fetch(new URL('/api-catalog/'+serviceId,base))
    assert.equal(publicPage.status,200)
    const html = await publicPage.text()
    assert.ok(html.includes('Verification endpoint'))
    assert.ok(!html.includes('CATALOG_PRIVATE_NOTE_VERIFICATION'))
    assert.ok(!html.includes('Simpan catatan'))
    assert.ok(!html.includes('Hapus layanan'))
    assert.ok(!html.includes('Hapus endpoint'))
    const adminPage = await fetch(new URL('/api-catalog/'+serviceId,base),{headers:{Cookie:'kitabsakti_session='+token}})
    const adminHtml = await adminPage.text()
    assert.ok(adminHtml.includes('Tambah endpoint'))
    assert.ok(adminHtml.includes('Hapus layanan'))
    assert.ok(adminHtml.includes('Hapus endpoint'))
    assert.ok(adminHtml.includes('CATALOG_PRIVATE_NOTE_VERIFICATION'))
    assert.equal((await request(`/api/catalog/${serviceId}/sync`,'POST',{})).status,400)
    const {rows:[beforeDelete]} = await pool.query('SELECT revision FROM api_services WHERE id=$1',[serviceId])
    const deleteEndpointUrl = `/api/catalog/${serviceId}/endpoints/${endpoint.id}`
    assert.equal((await request(deleteEndpointUrl,'DELETE',{revision:beforeDelete.revision},false)).status,401)
    assert.equal((await request(deleteEndpointUrl,'DELETE',{revision:beforeDelete.revision},true,'https://untrusted.example')).status,403)
    assert.equal((await request(deleteEndpointUrl,'DELETE',{revision:beforeDelete.revision-1})).status,409)
    assert.equal((await request(deleteEndpointUrl,'DELETE',{revision:beforeDelete.revision})).status,200)
    const {rows:[afterDelete]} = await pool.query('SELECT revision FROM api_services WHERE id=$1',[serviceId])
    assert.equal((await request(`/api/catalog/${serviceId}`,'DELETE',{revision:afterDelete.revision},false)).status,401)
    assert.equal((await request(`/api/catalog/${serviceId}`,'DELETE',{revision:afterDelete.revision},true,'https://untrusted.example')).status,403)
    assert.equal((await request(`/api/catalog/${serviceId}`,'DELETE',{revision:beforeDelete.revision})).status,409)
    assert.equal((await request(`/api/catalog/${serviceId}`,'DELETE',{revision:afterDelete.revision})).status,200)
    assert.equal((await fetch(new URL('/api-catalog/'+serviceId,base))).status,404)
  } finally {
    if(serviceId) await pool.query("DELETE FROM api_services WHERE id=$1 AND name='[Verification] API Catalog'",[serviceId])
    await pool.query('DELETE FROM sessions WHERE token_hash=$1',[tokenHash])
    await pool.end()
  }
})
