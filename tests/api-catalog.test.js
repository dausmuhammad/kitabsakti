import test from "node:test"
import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"
import { createServer } from "node:http"
import { parseOpenApi, planCatalogSync, sameDefinition } from "../src/lib/api-catalog-spec.js"
import { parseCatalogSpec } from "../src/lib/api-catalog-import.js"
import { sourceUrl, encryptSecret, decryptSecret, fetchOpenApi } from "../src/lib/api-catalog-fetch.js"
import { safeService } from "../src/lib/api-catalog-store.js"

function spec() {
  return { openapi:"3.0.3",info:{title:"Example",version:"1"},components:{schemas:{User:{type:"object",properties:{name:{type:"string"}}}}},paths:{"/users":{get:{summary:"List users",responses:{200:{description:"OK",content:{"application/json":{schema:{$ref:"#/components/schemas/User"}}}}}}}} }
}

function swaggerSpec() {
  return {
    swagger:"2.0",info:{title:"Swagger fixture",version:"1"},host:"api.example.com",basePath:"/v1",schemes:["https"],
    consumes:["application/json"],produces:["application/json"],security:[{basicAuth:[]}],
    securityDefinitions:{basicAuth:{type:"basic"},apiKey:{type:"apiKey",name:"X-API-Key",in:"header"}},
    definitions:{User:{type:"object",properties:{name:{type:"string"}}}},
    parameters:{Limit:{name:"limit",in:"query",type:"integer",default:20}},
    responses:{UserResponse:{description:"Created",schema:{$ref:"#/definitions/User"},examples:{"application/json":{name:"Demo"}}}},
    paths:{"/users":{parameters:[{$ref:"#/parameters/Limit"}],post:{summary:"Create user",parameters:[{name:"body",in:"body",required:true,schema:{$ref:"#/definitions/User"}}],responses:{201:{$ref:"#/responses/UserResponse"}}}},
      "/upload":{post:{summary:"Upload",consumes:["multipart/form-data"],security:[],parameters:[{name:"file",in:"formData",required:true,type:"file"},{name:"caption",in:"formData",type:"string"}],responses:{204:{description:"Uploaded"}}}}},
  }
}
test("Swagger 2 body, shared refs, schemas, security and server URL are normalized without mutating input", async () => {
  const source=swaggerSpec(), original=structuredClone(source)
  const endpoints=await parseCatalogSpec(source)
  assert.deepEqual(source,original)
  const create=endpoints.find(item=>item.path==="/users")
  assert.equal(create.method,"POST")
  assert.equal(create.definition.requestBody.required,true)
  assert.equal(create.definition.requestBody.content["application/json"].schema.properties.name.type,"string")
  assert.equal(create.definition.parameters[0].schema.default,20)
  assert.equal(create.definition.responses[201].content["application/json"].schema.properties.name.type,"string")
  assert.deepEqual(create.definition.security,[{basicAuth:[]}])
  assert.equal(create.definition.securitySchemes.basicAuth.scheme,"basic")
  assert.equal(create.definition.securitySchemes.apiKey.name,"X-API-Key")
  assert.equal(create.definition.servers[0].url,"https://api.example.com/v1")
})
test("Swagger 2 multipart file fields and anonymous security are preserved",async()=>{
  const upload=(await parseCatalogSpec(swaggerSpec())).find(item=>item.path==="/upload")
  const body=upload.definition.requestBody.content["multipart/form-data"].schema
  assert.equal(body.properties.file.type,"string")
  assert.equal(body.properties.file.format,"binary")
  assert.ok(body.required.includes("file"))
  assert.deepEqual(upload.definition.security,[])
})
test("Swagger 2 non-body parameters without a type carry an explicit fallback explanation",async()=>{
  const source=swaggerSpec()
  delete source.parameters.Limit.type
  const operation=(await parseCatalogSpec(source)).find(item=>item.path==="/users")
  assert.equal(operation.definition.parameters[0].schema.type,"string")
  assert.match(operation.definition.parameters[0].description,/Tipe tidak ditentukan/)
  assert.equal(source.parameters.Limit.type,undefined)
  assert.equal(source.parameters.Limit.description,undefined)
})
test("Swagger 2 schema changes are detected and external refs are rejected before conversion",async()=>{
  const source=swaggerSpec()
  const before=await parseCatalogSpec(source)
  source.definitions.User.properties.email={type:"string"}
  const changes=planCatalogSync(before.map(item=>({...item,source:"openapi"})),await parseCatalogSpec(source))
  assert.equal(changes.find(item=>item.key==="POST /users").kind,"updated")
  source.definitions.User={$ref:"http://127.0.0.1/private"}
  await assert.rejects(parseCatalogSpec(source),/eksternal/)
  await assert.rejects(parseCatalogSpec({swagger:"2.0",paths:{}}),/info/)
})

test("development local source requires exact origin and port and remains disabled in production", async () => {
  const previous = { mode:process.env.NODE_ENV, origins:process.env.API_CATALOG_ALLOWED_LOCAL_ORIGINS, hosts:process.env.API_CATALOG_ALLOWED_HOSTS }
  const server = createServer((_request,response) => { response.setHeader("Content-Type","application/json"); response.end(JSON.stringify(spec())) })
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve))
  const origin = "http://127.0.0.1:" + server.address().port
  try {
    process.env.NODE_ENV="development"
    process.env.API_CATALOG_ALLOWED_HOSTS=""
    process.env.API_CATALOG_ALLOWED_LOCAL_ORIGINS=origin
    assert.equal((await fetchOpenApi({source_url:origin+"/v3/api-docs",auth_type:"none"})).openapi,"3.0.3")
    assert.throws(()=>sourceUrl("http://127.0.0.1:1/v3/api-docs"))
    assert.throws(()=>sourceUrl(origin.replace("127.0.0.1","localhost")+"/v3/api-docs"))
    process.env.NODE_ENV="production"
    assert.throws(()=>sourceUrl(origin+"/v3/api-docs"))
    process.env.API_CATALOG_ALLOWED_HOSTS="127.0.0.1"
    await assert.rejects(fetchOpenApi({source_url:origin+"/v3/api-docs",auth_type:"none"}),/loopback/)
  } finally {
    await new Promise(resolve=>server.close(resolve))
    for(const [key,value] of Object.entries({NODE_ENV:previous.mode,API_CATALOG_ALLOWED_LOCAL_ORIGINS:previous.origins,API_CATALOG_ALLOWED_HOSTS:previous.hosts})) { if(value===undefined) delete process.env[key]; else process.env[key]=value }
  }
})

test("schema changes through references are detected and root/path security and parameters are inherited", () => {
  const before = spec()
  before.security = [{bearer:[]}]
  before.paths["/users"].parameters = [{name:"page",in:"query",schema:{type:"integer"}}]
  const parsed = parseOpenApi(before)
  const after = structuredClone(before)
  after.components.schemas.User.properties.email = {type:"string"}
  assert.equal(planCatalogSync([{...parsed[0],source:"openapi"}],parseOpenApi(after))[0].kind,"updated")
  assert.deepEqual(parsed[0].definition.security,[{bearer:[]}])
  assert.equal(parsed[0].definition.parameters[0].name,"page")
})
test("operation parameter overrides and explicitly anonymous security are respected", () => {
  const value = spec()
  value.security = [{bearer:[]}]
  value.paths["/users"].parameters = [{name:"page",in:"query",schema:{type:"string"}}]
  value.paths["/users"].get.parameters = [{name:"page",in:"query",schema:{type:"integer"}}]
  value.paths["/users"].get.security = []
  const operation = parseOpenApi(value)[0]
  assert.equal(operation.definition.parameters.length,1)
  assert.equal(operation.definition.parameters[0].schema.type,"integer")
  assert.deepEqual(operation.definition.security,[])
})
test("new, missing, unchanged and manual conflicts are separate; notes do not affect comparison", () => {
  const incoming = parseOpenApi(spec())
  assert.equal(planCatalogSync([],incoming)[0].kind,"added")
  assert.equal(planCatalogSync([{...incoming[0],source:"openapi",notes:"keep"}],incoming)[0].kind,"unchanged")
  assert.equal(planCatalogSync([{...incoming[0],source:"manual"}],incoming)[0].kind,"conflict")
  assert.equal(planCatalogSync([{...incoming[0],source:"manual"}],[]).length,0)
  assert.equal(planCatalogSync([{...incoming[0],source:"openapi"}],[])[0].kind,"missing")
  assert.equal(planCatalogSync([{...incoming[0],source:"openapi",missing:true}],incoming)[0].kind,"updated")
  assert.ok(sameDefinition({a:1,b:{c:2}},{b:{c:2},a:1}))
})
test("invalid specs and external refs are rejected; recursive schemas remain bounded", () => {
  assert.throws(() => parseOpenApi({...spec(),openapi:"2.0"}))
  const external = spec()
  external.components.schemas.User = {$ref:"https://untrusted.example/schema"}
  assert.throws(() => parseOpenApi(external),/eksternal/)
  const recursive = spec()
  recursive.components.schemas.User.properties.parent = {$ref:"#/components/schemas/User"}
  assert.doesNotThrow(() => parseOpenApi(recursive))
  const invalid = spec()
  invalid.paths["/users"].get.parameters = "bad"
  assert.throws(() => parseOpenApi(invalid),/array/)
})
test("source URLs require exact configured hostname and forbid credential/query tricks", async () => {
  const previous = process.env.API_CATALOG_ALLOWED_HOSTS
  process.env.API_CATALOG_ALLOWED_HOSTS = "api.example.com,127.0.0.1"
  try {
    assert.equal(sourceUrl("https://api.example.com/v3/api-docs").hostname,"api.example.com")
    for(const value of ["https://api.example.com.attacker.com/spec","https://user:secret@api.example.com/spec","file:///etc/passwd","https://api.example.com/spec?token=secret"]) assert.throws(() => sourceUrl(value))
    await assert.rejects(fetchOpenApi({source_url:"http://127.0.0.1:3000/spec",auth_type:"none"}),/loopback/)
  } finally { if(previous === undefined) delete process.env.API_CATALOG_ALLOWED_HOSTS; else process.env.API_CATALOG_ALLOWED_HOSTS = previous }
})
test("wildcard hosts match subdomains at DNS label boundaries only", () => {
  const previous=process.env.API_CATALOG_ALLOWED_HOSTS
  process.env.API_CATALOG_ALLOWED_HOSTS="*.apps.ocpclsdev.muf.co.id,api.example.com"
  try {
    for(const host of ["calculate-structure-credit-java-dev.apps.ocpclsdev.muf.co.id","tracking-order-digital-subcriber-kafka-java-dev.apps.ocpclsdev.muf.co.id","nested.service.apps.ocpclsdev.muf.co.id","api.example.com"])
      assert.equal(sourceUrl("http://"+host+"/v3/api-docs").hostname,host)
    for(const host of ["apps.ocpclsdev.muf.co.id","fakeapps.ocpclsdev.muf.co.id","apps.ocpclsdev.muf.co.id.attacker.com","service.apps.ocpclsdev.muf.co.id.attacker.com","service.other.muf.co.id","127.0.0.1"])
      assert.throws(()=>sourceUrl("http://"+host+"/v3/api-docs"))
    for(const pattern of ["*","*apps.ocpclsdev.muf.co.id","apps.*.muf.co.id","*.127.0.0.1","*.localhost"]){
      process.env.API_CATALOG_ALLOWED_HOSTS=pattern
      assert.throws(()=>sourceUrl("http://calculate-structure-credit-java-dev.apps.ocpclsdev.muf.co.id/v3/api-docs"))
    }
  } finally {if(previous===undefined) delete process.env.API_CATALOG_ALLOWED_HOSTS; else process.env.API_CATALOG_ALLOWED_HOSTS=previous}
})
test("source credentials encrypt with authenticated encryption and are never serialized", () => {
  const previous = process.env.API_CATALOG_ENCRYPTION_KEY
  process.env.API_CATALOG_ENCRYPTION_KEY = randomBytes(32).toString("hex")
  try {
    const encrypted = encryptSecret("dummy-token")
    assert.equal(decryptSecret(encrypted),"dummy-token")
    assert.ok(!encrypted.includes("dummy-token"))
    const service = {id:"example",auth_secret:encrypted,source_url:"https://private.example/spec",auth_type:"bearer",auth_header:null,sync_error:"private message",interval_minutes:60,next_sync_at:null}
    for(const user of [null,{role:"editor"},{role:"admin"}]) assert.ok(!JSON.stringify(safeService(service,user)).includes(encrypted))
    assert.equal(safeService(service,null).source_url,undefined)
    assert.equal(safeService(service,{role:"editor"}).sync_error,undefined)
    assert.equal(safeService(service,{role:"admin"}).has_secret,true)
  } finally { if(previous === undefined) delete process.env.API_CATALOG_ENCRYPTION_KEY; else process.env.API_CATALOG_ENCRYPTION_KEY = previous }
})
