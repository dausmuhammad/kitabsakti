import test from "node:test"
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import pg from "pg"
import { saveService, saveEndpoint, deleteService, deleteEndpoint, catalogDetail, listCatalog, searchCatalog, prepareSync, applySync } from "../src/lib/api-catalog-store.js"

test("database lifecycle: roles, mixed sources, atomic conflicts, stale reviews and note preservation", { skip:!process.env.DATABASE_URL }, async () => {
  const schema = "catalog_test_" + randomUUID().replaceAll("-", "")
  const control = new pg.Pool({connectionString:process.env.DATABASE_URL})
  let pool
  const oldHosts = process.env.API_CATALOG_ALLOWED_HOSTS
  process.env.API_CATALOG_ALLOWED_HOSTS = "api.example.com"
  try {
    await control.query(`CREATE SCHEMA ${schema}`)
    pool = new pg.Pool({connectionString:process.env.DATABASE_URL,options:`-c search_path=${schema}`})
    await pool.query(await readFile(new URL("../db/schema.sql",import.meta.url),"utf8"))
    await pool.query(await readFile(new URL("../db/api-catalog.sql",import.meta.url),"utf8"))
    const {rows:[admin]} = await pool.query("INSERT INTO users(name,email,password_hash,role) VALUES('Test Admin','test@example.com','not-a-login-hash','admin') RETURNING id,role")
    const editor = {role:"editor"}
    let service = await saveService(pool,admin,{name:"Test API",team_code:"BAS",description:"",visibility:"internal",source_url:"https://api.example.com/v3/api-docs",auth_type:"none",interval_minutes:0})
    assert.equal((await pool.query("SELECT count(*)::int AS count FROM spaces")).rows[0].count,0)
    assert.equal(Object.hasOwn(service,"space_id"),false)
    // Exercise migration of an existing catalog without removing its services.
    await pool.query("ALTER TABLE api_services ADD COLUMN space_id uuid REFERENCES spaces(id)")
    await pool.query(await readFile(new URL("../db/api-catalog.sql",import.meta.url),"utf8"))
    assert.equal((await listCatalog(pool,admin))[0].id,service.id)
    assert.equal(service.team_code,"BAS")
    const beforeTeamChange = service
    const allowedHosts = process.env.API_CATALOG_ALLOWED_HOSTS
    process.env.API_CATALOG_ALLOWED_HOSTS = ""
    try {
      service = await saveService(pool,admin,{action:"team",team_code:"BPS",revision:service.revision},service.id)
      assert.equal(service.team_code,"BPS")
      assert.equal(service.source_url,beforeTeamChange.source_url)
      assert.equal(service.name,beforeTeamChange.name)
      assert.equal(service.revision,beforeTeamChange.revision+1)
      assert.equal((await catalogDetail(pool,service.id,admin)).service.team_code,"BPS")
      await assert.rejects(saveService(pool,admin,{action:"team",team_code:"AMS",revision:beforeTeamChange.revision},service.id),{status:409})
    } finally { process.env.API_CATALOG_ALLOWED_HOSTS = allowedHosts }
    await assert.rejects(saveService(pool,admin,{...service,team_code:"UNKNOWN"},service.id),{status:400})
    assert.equal((await listCatalog(pool,null)).length,0)
    await assert.rejects(catalogDetail(pool,service.id,null),{status:404})
    await assert.rejects(saveService(pool,editor,{}),{status:403})
    const definition = {summary:"Manual user",responses:{200:{description:"OK"}}}
    const endpoint = await saveEndpoint(pool,editor,service.id,{method:"POST",path:"/users",title:"Manual user",tags:["Users"],definition,revision:service.revision})
    let detail = await catalogDetail(pool,service.id,admin)
    await saveEndpoint(pool,editor,service.id,{action:"notes",notes:"preserve me",revision:detail.service.revision},endpoint.id)
    const fixture = paths => ({openapi:"3.0.3",info:{title:"Test",version:"1"},paths})
    const firstSpec = fixture({"/users":{post:{summary:"Imported user",responses:{200:{description:"OK"}}}},"/obsolete":{get:{responses:{200:{description:"OK"}}}}})
    const prepare = spec => prepareSync(pool,service.id,admin,{fetchSpec:async()=>spec})
    let review = await prepare(firstSpec)
    assert.equal(review.changes.filter(item=>item.kind==="conflict").length,1)
    await assert.rejects(applySync(pool,service.id,review.id,{},admin),{status:400})
    assert.equal((await catalogDetail(pool,service.id,admin)).endpoints.length,1)
    await applySync(pool,service.id,review.id,{"POST /users":"manual"},admin)
    detail = await catalogDetail(pool,service.id,admin)
    assert.equal(detail.endpoints.find(item=>item.id===endpoint.id).source,"manual")
    assert.equal(detail.endpoints.find(item=>item.id===endpoint.id).notes,"preserve me")
    assert.equal((await searchCatalog(pool,"user",null)).length,0)
    assert.equal((await searchCatalog(pool,"user",editor)).length,1)
    review = await prepare(firstSpec)
    await saveEndpoint(pool,editor,service.id,{action:"notes",notes:"new note",revision:detail.service.revision},endpoint.id)
    await assert.rejects(applySync(pool,service.id,review.id,{"POST /users":"openapi"},admin),{status:409})
    const secondSpec = fixture({"/users":{post:{summary:"Imported user",responses:{201:{description:"Created"}}}},"/new":{get:{responses:{200:{description:"OK"}}}}})
    review = await prepare({swagger:"2.0",info:secondSpec.info,paths:secondSpec.paths})
    const {rows:[snapshot]}=await pool.query("SELECT spec FROM api_sync_runs WHERE id=$1",[review.id])
    assert.equal(snapshot.spec.swagger,"2.0")
    await applySync(pool,service.id,review.id,{"POST /users":"openapi"},admin)
    detail = await catalogDetail(pool,service.id,admin)
    assert.equal(detail.endpoints.length,3)
    assert.equal(detail.endpoints.find(item=>item.path==="/obsolete").missing,true)
    assert.equal(detail.endpoints.find(item=>item.id===endpoint.id).notes,"new note")
    assert.equal(detail.endpoints.find(item=>item.id===endpoint.id).source,"openapi")
    const examples = {request:{"application/json":{otr:200000000,tenor:36}},201:{"application/json":{ok:true}}}
    await assert.rejects(saveEndpoint(pool,null,service.id,{action:"examples",examples,revision:detail.service.revision},endpoint.id),{status:403})
    await saveEndpoint(pool,editor,service.id,{action:"examples",examples,revision:detail.service.revision},endpoint.id)
    review = await prepare(fixture({"/users":{post:{summary:"Updated source",responses:{201:{description:"Changed"}}}}}))
    await applySync(pool,service.id,review.id,{},admin)
    detail = await catalogDetail(pool,service.id,admin)
    assert.deepEqual(detail.endpoints.find(item=>item.id===endpoint.id).payload_examples,examples)
    assert.equal(detail.endpoints.find(item=>item.id===endpoint.id).title,"Updated source")
    await assert.rejects(saveEndpoint(pool,editor,service.id,{revision:detail.service.revision},endpoint.id),{status:400})
    await assert.rejects(prepareSync(pool,service.id,editor),{status:403})
    await assert.rejects(prepareSync(pool,service.id,admin,{fetchSpec:async()=>{throw Object.assign(new Error("Unavailable"),{status:502})}}),{status:502})
    assert.equal((await catalogDetail(pool,service.id,admin)).endpoints.length,3)
    service = await saveService(pool,admin,{...detail.service,visibility:"public",auth_type:"none",interval_minutes:0},service.id)
    const publicDetail = await catalogDetail(pool,service.id,null)
    assert.equal(publicDetail.service.source_url,undefined)
    assert.equal(publicDetail.service.team_code,"BPS")
    assert.ok(publicDetail.endpoints.every(item=>item.notes===undefined))
    assert.equal((await listCatalog(pool,null)).length,1)
    assert.ok((await searchCatalog(pool,"user",null)).length>0)
    assert.ok(service.revision>1)
    await assert.rejects(deleteService(pool,editor,service.id,{revision:service.revision}),{status:403})
    await assert.rejects(deleteService(pool,admin,service.id,{revision:service.revision-1}),{status:409})
    await assert.rejects(deleteEndpoint(pool,null,service.id,endpoint.id,{revision:service.revision}),{status:403})
    await assert.rejects(deleteEndpoint(pool,editor,service.id,endpoint.id,{revision:service.revision}),{status:400})
    const manual = await saveEndpoint(pool,editor,service.id,{method:"DELETE",path:"/manual-delete-test",title:"Disposable manual endpoint",tags:[],definition,revision:service.revision})
    detail = await catalogDetail(pool,service.id,admin)
    await assert.rejects(deleteEndpoint(pool,editor,service.id,manual.id,{revision:service.revision}),{status:409})
    const other = await saveService(pool,admin,{name:"Other service",visibility:"internal",team_code:"BAS"})
    await assert.rejects(deleteEndpoint(pool,editor,other.id,manual.id,{revision:other.revision}),{status:404})
    review = await prepare(firstSpec)
    await deleteEndpoint(pool,editor,service.id,manual.id,{revision:detail.service.revision})
    const afterDelete = await catalogDetail(pool,service.id,admin)
    assert.ok(afterDelete.endpoints.every(item=>item.id!==manual.id))
    assert.equal(afterDelete.service.revision,detail.service.revision+1)
    await assert.rejects(applySync(pool,service.id,review.id,{},admin),{status:409})
    await assert.rejects(deleteEndpoint(pool,editor,service.id,manual.id,{revision:afterDelete.service.revision}),{status:404})
    await deleteService(pool,admin,service.id,{revision:afterDelete.service.revision})
    await assert.rejects(catalogDetail(pool,service.id,admin),{status:404})
    assert.equal((await pool.query("SELECT count(*)::int AS count FROM api_endpoints WHERE service_id=$1",[service.id])).rows[0].count,0)
    assert.equal((await pool.query("SELECT count(*)::int AS count FROM api_sync_runs WHERE service_id=$1",[service.id])).rows[0].count,0)
    assert.equal((await catalogDetail(pool,other.id,admin)).service.name,"Other service")
  } finally {
    if (pool) await pool.end()
    // Only this test's randomly named schema can be removed.
    if (/^catalog_test_[a-f0-9]{32}$/.test(schema)) await control.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`)
    await control.end()
    if(oldHosts===undefined) delete process.env.API_CATALOG_ALLOWED_HOSTS; else process.env.API_CATALOG_ALLOWED_HOSTS=oldHosts
  }
})
