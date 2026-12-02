"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { HttpMethodBadge } from "@/components/common/HttpMethodBadge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EndpointForm, ServiceForm } from "./CatalogForms"
import { CatalogSync } from "./CatalogSync"
import { editorRequest } from "@/lib/editor-request"
import { mediaExample } from "@/lib/api-payload-example"
import { PayloadExampleForm } from "./PayloadExampleForm"

function PayloadView({ value, response = false, service, endpoint, editable, group = "request" }) {
  const [feedback, setFeedback] = useState("")
  const overrides = endpoint?.payload_examples?.[group] ?? {}
  const content = { ...Object.fromEntries(Object.keys(overrides).map(type => [type, {}])), ...value.content }
  if (!Object.keys(content).length && editable && endpoint?.source === "openapi") content["application/json"] = {}
  return <div className="space-y-4">{Object.entries(content).map(([type, media]) => {
    const manual = Object.hasOwn(overrides, type)
    const example = manual ? overrides[type] : mediaExample(media, { response })
    const text = typeof example === "string" ? example : JSON.stringify(example, null, 2)
    return <section key={type} className="space-y-2">
      <Badge variant="outline">{type}</Badge>
      <p className="text-xs text-muted-foreground">{manual ? "Contoh manual — periksa kembali jika struktur API berubah." : "Contoh payload dari example atau schema OpenAPI. Nilai hasil schema adalah ilustrasi; sesuaikan sebelum digunakan."}</p>
      <Tabs defaultValue="example"><TabsList><TabsTrigger value="example">Example Value</TabsTrigger><TabsTrigger value="schema">Schema</TabsTrigger></TabsList>
        <TabsContent value="example" className="space-y-2"><Button variant="outline" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(text); setFeedback("Payload disalin.") } catch { setFeedback("Gagal menyalin. Salin teks payload secara manual.") } }}>Salin payload</Button><pre className="max-h-[32rem] overflow-auto rounded-lg border bg-muted/40 p-4 font-mono text-xs leading-relaxed">{text}</pre></TabsContent>
        <TabsContent value="schema"><JsonView value={media.schema ?? media} /></TabsContent>
      </Tabs>
      {editable && endpoint?.source === "openapi" && <PayloadExampleForm key={`${endpoint.id}:${service.revision}:${group}:${type}`} service={service} endpoint={endpoint} group={group} type={type} />}
    </section>
  })}{!Object.keys(content).length && <p className="text-sm text-muted-foreground">Tidak ada body pada spesifikasi.</p>}{feedback && <p role="status" className="text-sm text-muted-foreground">{feedback}</p>}</div>
}

const formatDate = value => value ? new Intl.DateTimeFormat("id-ID", { dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta" }).format(new Date(value)) + " WIB" : "Belum pernah"
function JsonView({ value }) { return <pre className="max-h-[32rem] overflow-auto rounded-lg border bg-muted/40 p-4 font-mono text-xs leading-relaxed">{JSON.stringify(value,null,2)}</pre> }

export function CatalogDetail({ service, endpoints, selectedId, role, pendingRunId }) {
  const router = useRouter()
  const endpoint = endpoints.find(item => item.id === selectedId) ?? endpoints[0]
  const [notes,setNotes] = useState(endpoint?.notes ?? "")
  const [pending,setPending] = useState(false)
  const [feedback,setFeedback] = useState(null)
  const editable = ["admin","editor"].includes(role)
  async function saveNotes() {
    setPending(true);setFeedback(null)
    try {
      await editorRequest(`/api/catalog/${service.id}/endpoints/${endpoint.id}`,{method:"PATCH",body:{action:"notes",notes,revision:service.revision}})
      setFeedback({message:"Catatan tersimpan."});router.refresh()
    } catch(error) {setFeedback({error:error.message})} finally {setPending(false)}
  }
  return <div className="space-y-6">
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2"><Badge variant="outline">{service.visibility === "public" ? "Publik" : "Internal"}</Badge><Badge variant="secondary">{service.team_code ?? "Tim belum ditentukan"}</Badge><span className="text-sm text-muted-foreground">{endpoints.length} endpoint</span></div>
      <h1 className="break-words text-3xl font-semibold tracking-tight">{service.name}</h1>
      {service.description && <p className="whitespace-pre-wrap text-muted-foreground">{service.description}</p>}
      <div className="flex flex-wrap items-start gap-2">
        {editable && <EndpointForm service={service} />}
        {role === "admin" && <><ServiceForm key={service.revision} service={service} /><CatalogSync service={service} pendingRunId={pendingRunId} /></>}
      </div>
      {role === "admin" && <div className="space-y-1 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
        <p className="break-all">{service.source_url ?? "Katalog manual — belum terhubung OpenAPI"}</p>
        <p>Sinkron terakhir: {formatDate(service.last_synced_at)} · Pemeriksaan terakhir: {formatDate(service.last_checked_at)}</p>
        <p>Jadwal: {service.interval_minutes ? `setiap ${service.interval_minutes} menit` : "manual saja"}</p>
        {service.sync_error && <p role="alert" className="text-destructive">{service.sync_error} Katalog terakhir tetap tersedia.</p>}
      </div>}
    </div>
    {!endpoint ? <p className="text-muted-foreground">Belum ada endpoint. Tambahkan secara manual atau sinkronkan spesifikasi OpenAPI.</p> : <article className="space-y-5 border-t pt-6">
      <div className="flex flex-wrap items-center gap-2"><HttpMethodBadge method={endpoint.method} /><Badge variant="outline">{endpoint.source === "manual" ? "Manual" : "OpenAPI"}</Badge>{endpoint.missing && <Badge variant="secondary">Tidak ada di sumber terbaru</Badge>}{endpoint.definition.deprecated && <Badge variant="secondary">Deprecated</Badge>}</div>
      <code className="block break-all text-sm">{endpoint.path}</code>
      <h2 className="break-words text-2xl font-semibold">{endpoint.title}</h2>
      {endpoint.definition.description && <p className="whitespace-pre-wrap text-muted-foreground">{endpoint.definition.description}</p>}
      {endpoint.missing && <p className="rounded-lg border p-3 text-sm">Endpoint ini tidak ditemukan pada sinkronisasi terakhir. Dokumentasi sebelumnya tetap disimpan untuk ditinjau.</p>}
      {editable && endpoint.source === "manual" && <EndpointForm service={service} endpoint={endpoint} />}
      <Tabs defaultValue="request">
        <TabsList className="h-auto flex-wrap justify-start" aria-label="Detail endpoint"><TabsTrigger value="request">Request</TabsTrigger><TabsTrigger value="response">Response</TabsTrigger><TabsTrigger value="auth">Autentikasi</TabsTrigger>{editable && <TabsTrigger value="notes">Catatan tambahan</TabsTrigger>}</TabsList>
        <TabsContent value="request" className="space-y-4 pt-3">
          <h3 className="font-medium">Parameters</h3>
          {endpoint.definition.parameters?.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b">{["Nama","Lokasi","Tipe","Wajib","Keterangan"].map(label => <th key={label} className="p-2 font-medium">{label}</th>)}</tr></thead><tbody>{endpoint.definition.parameters.map((parameter,index) => <tr key={index} className="border-b"><td className="break-all p-2">{parameter.name}</td><td className="p-2">{parameter.in}</td><td className="p-2">{Array.isArray(parameter.schema?.type) ? parameter.schema.type.join(" / ") : parameter.schema?.type ?? "—"}</td><td className="p-2">{parameter.required ? "Ya" : "Tidak"}</td><td className="p-2">{parameter.description ?? "—"}</td></tr>)}</tbody></table></div> : <p className="text-sm text-muted-foreground">Tidak ada parameter.</p>}
          <h3 className="font-medium">Request body</h3>
          {(endpoint.definition.requestBody || endpoint.source === "openapi") ? <PayloadView key={endpoint.id} value={endpoint.definition.requestBody ?? {}} service={service} endpoint={endpoint} editable={editable} /> : <p className="text-sm text-muted-foreground">Tidak ada request body.</p>}
          {endpoint.definition.servers?.length > 0 && <><h3 className="font-medium">Server</h3><JsonView value={endpoint.definition.servers} /></>}
        </TabsContent>
        <TabsContent value="response" className="space-y-5 pt-3">{Object.entries(endpoint.definition.responses ?? {}).filter(([status]) => !status.startsWith("x-")).map(([status,response]) => <section key={status} className="space-y-2"><div className="flex flex-wrap items-center gap-2"><Badge variant="outline">{status}</Badge><span className="text-sm">{response.description}</span></div><PayloadView key={endpoint.id} value={response} response service={service} endpoint={endpoint} editable={editable} group={status} /></section>)}</TabsContent>
        <TabsContent value="auth" className="space-y-3 pt-3"><h3 className="font-medium">Kebutuhan autentikasi endpoint</h3>{endpoint.definition.security?.length ? <JsonView value={{security:endpoint.definition.security,...(endpoint.definition.securitySchemes ? {schemes:endpoint.definition.securitySchemes} : {})}} /> : <p className="text-sm text-muted-foreground">Tidak ada persyaratan autentikasi pada spesifikasi endpoint.</p>}</TabsContent>
        {editable && <TabsContent value="notes" className="space-y-3 pt-3"><p className="text-sm text-muted-foreground">Catatan internal tim disimpan terpisah dan tetap ada setelah sinkronisasi.</p><Label htmlFor="catalog-notes">Catatan tim</Label><Textarea id="catalog-notes" rows={6} maxLength={20000} value={notes} onChange={event => setNotes(event.target.value)} /><Button disabled={pending} onClick={saveNotes}>{pending ? "Menyimpan…" : "Simpan catatan"}</Button>{feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{feedback.error ?? feedback.message}</p>}</TabsContent>}
      </Tabs>
    </article>}
  </div>
}


