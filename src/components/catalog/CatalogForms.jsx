"use client"

import { useId, useState } from "react"
import { useRouter } from "next/navigation"
import { ValidatedForm } from "@/components/ui/validated-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { editorRequest } from "@/lib/editor-request"
import { notify } from "@/lib/notify"
import { catalogMethods } from "@/lib/api-catalog-spec"
import { HttpMethodBadge } from "@/components/common/HttpMethodBadge"
import { catalogTeams } from "@/lib/catalog-teams"

export function CatalogSelect({ id, value, onChange, options, required = false }) {
  return <Select value={String(value)} onValueChange={onChange}>
    <SelectTrigger id={id} data-value={String(value)} aria-required={required} className="w-full"><SelectValue placeholder="Pilih opsi" /></SelectTrigger>
    <SelectContent>{options.map(option => <SelectItem key={option.value} value={String(option.value)}>{option.label}</SelectItem>)}</SelectContent>
  </Select>
}

export function ServiceForm({ service }) {
  const router = useRouter()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [fields, setFields] = useState({ name: service?.name ?? "", description: service?.description ?? "", visibility: service?.visibility ?? "internal", source_url: service?.source_url ?? "", auth_type: service?.auth_type ?? "none", auth_header: service?.auth_header ?? "", interval_minutes: service?.interval_minutes ?? 0, auth_secret: "" })
  const set = (key, value) => setFields(previous => ({ ...previous, [key]: value }))
  const [teamCode, setTeamCode] = useState(service?.team_code ?? "")
  const needsSecret = fields.auth_type !== "none" && (!service?.has_secret || fields.source_url !== service.source_url || fields.auth_type !== service.auth_type || fields.auth_header !== (service.auth_header ?? ""))
  async function submit(event) {
    event.preventDefault(); setPending(true); setError("")
    if (!teamCode) { setError("Pilih tim pemilik layanan."); setPending(false); return }
    try {
      const onlyTeam = service && Object.entries(fields).every(([key, value]) => key === "auth_secret" ? value === "" : value === (service[key] ?? (key === "interval_minutes" ? 0 : "")))
      const body = onlyTeam ? { action: "team", team_code: teamCode, revision: service.revision } : { ...fields, team_code: teamCode, interval_minutes: fields.source_url ? Number(fields.interval_minutes) : 0, revision: service?.revision }
      const result = await editorRequest("/api/catalog" + (service ? "/" + service.id : ""), { method: service ? "PATCH" : "POST", body })
      notify(service ? "Pengaturan layanan tersimpan." : "Layanan API berhasil ditambahkan.")
      setOpen(false)
      if (!service) router.push("/api-catalog/" + result.id)
      else {
        const query = new URLSearchParams(window.location.search)
        query.delete("saved")
        router.replace(`/api-catalog/${result.id}?${query}`)
      }
      router.refresh()
    } catch (error) { setError(error.message) } finally { setPending(false) }
  }
  return <Dialog open={open} onOpenChange={value => { if (!pending) { setOpen(value); setError("") } }}>
    <DialogTrigger asChild><Button variant={service ? "outline" : "default"}>{service ? "Pengaturan layanan" : "Tambah layanan"}</Button></DialogTrigger>
    <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
      <DialogHeader><DialogTitle>{service ? "Pengaturan layanan" : "Tambah layanan API"}</DialogTitle><DialogDescription>Tentukan layanan dan tim pemiliknya. Hubungkan Swagger/OpenAPI untuk mengimpor endpoint.</DialogDescription></DialogHeader>
      <ValidatedForm onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2 sm:col-span-2"><Label required htmlFor={id+"team"}>Tim pemilik</Label><CatalogSelect required id={id+"team"} value={teamCode} onChange={setTeamCode} options={catalogTeams.map(team => ({value:team.code,label:team.code+" — "+team.name}))} /></div>
        <div className="grid gap-2 sm:col-span-2"><Label required htmlFor={id+"name"}>Nama layanan</Label><Input id={id+"name"} required maxLength={80} value={fields.name} onChange={event => set("name",event.target.value)} /></div>
        <div className="grid gap-2 sm:col-span-2"><Label htmlFor={id+"description"}>Deskripsi</Label><Textarea id={id+"description"} maxLength={2000} value={fields.description} onChange={event => set("description",event.target.value)} /></div>
        <div className="grid gap-2"><Label required htmlFor={id+"visibility"}>Akses layanan</Label><CatalogSelect required id={id+"visibility"} value={fields.visibility} onChange={value => set("visibility",value)} options={[{value:"internal",label:"Internal — perlu masuk"},{value:"public",label:"Publik — tanpa masuk"}]} /></div>
        <div className="grid gap-2"><Label required htmlFor={id+"interval"}>Jadwal sinkronisasi</Label><CatalogSelect required id={id+"interval"} value={fields.interval_minutes} onChange={value => set("interval_minutes",value)} options={[{value:0,label:"Tanpa jadwal otomatis"},{value:15,label:"Setiap 15 menit"},{value:60,label:"Setiap jam"},{value:1440,label:"Setiap hari"}]} /></div>
        <div className="grid gap-2 sm:col-span-2"><Label htmlFor={id+"url"}>URL OpenAPI (opsional)</Label><Input id={id+"url"} type="url" placeholder="https://api.example.com/v3/api-docs" value={fields.source_url} onChange={event => set("source_url",event.target.value)} /><p className="text-xs text-muted-foreground">Opsional. Tanpa URL ini, endpoint dikelola langsung di katalog. Domain sumber harus diizinkan oleh administrator server.</p></div>
        {fields.source_url && <>
          <div className="grid gap-2"><Label required htmlFor={id+"auth"}>Autentikasi OpenAPI</Label><CatalogSelect required id={id+"auth"} value={fields.auth_type} onChange={value => set("auth_type",value)} options={[{value:"none",label:"Tanpa autentikasi"},{value:"bearer",label:"Bearer token"},{value:"header",label:"Header API key"}]} /></div>
          {fields.auth_type === "header" && <div className="grid gap-2"><Label required htmlFor={id+"header"}>Nama header</Label><Input id={id+"header"} maxLength={100} pattern="[A-Za-z0-9-]+" data-pattern-message="Nama header hanya boleh berisi huruf, angka, dan tanda hubung." required value={fields.auth_header} onChange={event => set("auth_header",event.target.value)} placeholder="X-API-Key" /></div>}
          {fields.auth_type !== "none" && <div className="grid gap-2 sm:col-span-2"><Label required={needsSecret} htmlFor={id+"secret"}>Token atau API key</Label><Input required={needsSecret} maxLength={4096} id={id+"secret"} type="password" autoComplete="new-password" value={fields.auth_secret} onChange={event => set("auth_secret",event.target.value)} placeholder={needsSecret ? "Masukkan token atau API key" : "Biarkan kosong jika tidak ingin mengganti"} /><p className="text-xs text-muted-foreground">Kunci akses disimpan terenkripsi dan hanya digunakan untuk mengambil spesifikasi OpenAPI. Sumber yang memerlukan autentikasi harus menggunakan HTTPS.</p></div>}
        </>}
        {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
        <div className="flex justify-end sm:col-span-2">
          <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan layanan"}</Button>
        </div>
      </ValidatedForm>
    </DialogContent>
  </Dialog>
}

function schemaOf(value) {
  if (value === null) return { nullable: true }
  if (Array.isArray(value)) return { type:"array",items:value.length ? schemaOf(value[0]) : {} }
  if (typeof value === "object") return { type:"object",properties:Object.fromEntries(Object.entries(value).map(([key,item]) => [key,schemaOf(item)])) }
  return { type:typeof value === "number" && Number.isInteger(value) ? "integer" : typeof value }
}
const json = value => JSON.stringify(value, null, 2)

export function EndpointForm({ service, endpoint }) {
  const router = useRouter()
  const id = useId()
  const [open,setOpen] = useState(false)
  const [pending,setPending] = useState(false)
  const [error,setError] = useState("")
  const [method,setMethod] = useState(endpoint?.method ?? "GET")
  const [requiresAuth,setRequiresAuth] = useState(Boolean(endpoint?.definition.security?.length))
  async function submit(event) {
    event.preventDefault(); setPending(true); setError("")
    try {
      const data = Object.fromEntries(new FormData(event.currentTarget))
      const parameters = JSON.parse(data.parameters)
      const responses = JSON.parse(data.responses)
      const definition = { summary:data.title,description:data.description,parameters,responses,security:requiresAuth ? [{ bearerAuth:[] }] : [],securitySchemes:requiresAuth ? {bearerAuth:{type:"http",scheme:"bearer"}} : {} }
      if (data.request.trim()) { const example = JSON.parse(data.request); definition.requestBody = { content:{"application/json":{ schema:schemaOf(example),example }} } }
      const result = await editorRequest(`/api/catalog/${service.id}/endpoints` + (endpoint ? "/" + endpoint.id : ""), { method:endpoint ? "PATCH" : "POST",body:{revision:service.revision,method,path:data.path,title:data.title,tags:data.tags.split(",").map(tag => tag.trim()).filter(Boolean),definition} })
      notify(endpoint ? "Endpoint diperbarui." : "Endpoint berhasil ditambahkan."); setOpen(false); router.push(`/api-catalog/${service.id}?endpoint=${result.id}`); router.refresh()
    } catch (error) { setError(error instanceof SyntaxError ? "Periksa format JSON pada parameter, request body, dan response." : error.message) } finally { setPending(false) }
  }
  return <Dialog open={open} onOpenChange={value => { if (!pending) {setOpen(value);setError("")} }}>
    <DialogTrigger asChild><Button variant={endpoint ? "outline" : "default"}>{endpoint ? "Edit endpoint" : "Tambah endpoint"}</Button></DialogTrigger>
    <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader><DialogTitle>{endpoint ? "Edit endpoint" : "Tambah endpoint"}</DialogTitle><DialogDescription>Kelola detail endpoint di katalog. Contoh payload hanya untuk dokumentasi dan tidak mengirim request ke API.</DialogDescription></DialogHeader>
      <ValidatedForm onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2"><Label required htmlFor={id+"method"}>Metode HTTP</Label><CatalogSelect required id={id+"method"} value={method} onChange={setMethod} options={catalogMethods.map(method => ({value:method,label:<HttpMethodBadge method={method} />}))} /></div>
        <div className="grid gap-2"><Label required htmlFor={id+"path"}>Path</Label><Input id={id+"path"} name="path" pattern={"/[^\\s?#]*"} data-pattern-message="Path harus diawali / tanpa spasi, query, atau fragment." required defaultValue={endpoint?.path ?? "/api/v1/resource"} maxLength={1000} /></div>
        <div className="grid gap-2"><Label required htmlFor={id+"title"}>Nama endpoint</Label><Input id={id+"title"} name="title" required defaultValue={endpoint?.title} maxLength={200} /></div>
        <div className="grid gap-2"><Label htmlFor={id+"tags"}>Tag (pisahkan dengan koma)</Label><Input id={id+"tags"} name="tags" defaultValue={endpoint?.tags.join(", ") ?? "General"} maxLength={800} /></div>
        <div className="grid gap-2 sm:col-span-2"><Label htmlFor={id+"description"}>Deskripsi</Label><Textarea id={id+"description"} name="description" defaultValue={endpoint?.definition.description ?? ""} /></div>
        <div className="flex items-center gap-2 sm:col-span-2"><Checkbox id={id+"auth"} checked={requiresAuth} onCheckedChange={value => setRequiresAuth(value === true)} /><Label htmlFor={id+"auth"}>Endpoint memerlukan Bearer token</Label></div>
        <div className="grid gap-2 sm:col-span-2"><Label required htmlFor={id+"parameters"}>Parameter (JSON OpenAPI)</Label><Textarea id={id+"parameters"} name="parameters" required data-json="array" className="font-mono text-xs" rows={4} defaultValue={json(endpoint?.definition.parameters ?? [])} /><p className="text-xs text-muted-foreground">Contoh: [{`{"name":"page","in":"query","schema":{"type":"integer"}}`}]</p></div>
        <div className="grid gap-2 sm:col-span-2"><Label htmlFor={id+"request"}>Contoh request body JSON (opsional)</Label><Textarea id={id+"request"} name="request" data-json="any" className="font-mono text-xs" rows={4} defaultValue={endpoint?.definition.requestBody?.content?.["application/json"]?.example !== undefined ? json(endpoint.definition.requestBody.content["application/json"].example) : ""} /></div>
        <div className="grid gap-2 sm:col-span-2"><Label required htmlFor={id+"responses"}>Response (JSON OpenAPI)</Label><Textarea id={id+"responses"} name="responses" data-json="object" required className="font-mono text-xs" rows={8} defaultValue={json(endpoint?.definition.responses ?? {200:{description:"Berhasil",content:{"application/json":{example:{status:"ok"}}}}})} /></div>
        {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
        <Button type="submit" disabled={pending} className="justify-self-start">{pending ? "Menyimpan…" : "Simpan endpoint"}</Button>
      </ValidatedForm>
    </DialogContent>
  </Dialog>
}

