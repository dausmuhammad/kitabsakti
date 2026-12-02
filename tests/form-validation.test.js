import test from "node:test"
import assert from "node:assert/strict"
import { fieldError } from "../src/lib/form-validation.js"

test("required fields reject whitespace while optional empty fields remain valid", () => {
  assert.ok(fieldError({value:"  ",required:true}))
  assert.equal(fieldError({value:"",json:"any"}),"")
  assert.equal(fieldError({value:"BAS",required:true}),"")
})
test("email, HTTP URLs, lengths and confirmation are checked before submitting", () => {
  assert.ok(fieldError({value:"name@",type:"email"}))
  assert.equal(fieldError({value:"user@example.com",type:"email"}),"")
  assert.ok(fieldError({value:"ftp://example.com",type:"url"}))
  assert.equal(fieldError({value:"http://localhost:8100/v3/api-docs",type:"url"}),"")
  assert.ok(fieldError({value:"short",minLength:12}))
  assert.ok(fieldError({value:"different",matches:"password"}))
})
test("JSON shape and endpoint paths are validated with helpful errors", () => {
  assert.ok(fieldError({value:'{"broken":}',json:"any"}))
  assert.ok(fieldError({value:"{}",json:"array"}))
  assert.ok(fieldError({value:"null",json:"object"}))
  assert.equal(fieldError({value:"[]",json:"array"}),"")
  assert.equal(fieldError({value:'{"200":{"description":"OK"}}',json:"object"}),"")
  assert.ok(fieldError({value:"/has space",pattern:"/[^\\s?#]*"}))
  assert.equal(fieldError({value:"/users",pattern:"/[^\\s?#]*"}),"")
})
