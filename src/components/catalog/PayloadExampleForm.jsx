"use client"

import { useId, useState } from "react"
import { useRouter } from "next/navigation"
import { ValidatedForm } from "@/components/ui/validated-form"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { editorRequest } from "@/lib/editor-request"

export function PayloadExampleForm({ service, endpoint, group, type }) {
  const id = useId()
  const router = useRouter()
  const saved = endpoint.payload_examples?.[group]?.[type]
  const [value, setValue] = useState(saved === undefined ? "" : JSON.stringify(saved, null, 2))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  async function submit(event) {
    event.preventDefault()
    setError("")
    let parsed
    try { if (value.trim()) parsed = JSON.parse(value) } catch { setError("Masukkan JSON yang valid."); return }
    const examples = structuredClone(endpoint.payload_examples ?? {})
    examples[group] = { ...examples[group] }
    if (value.trim()) examples[group][type] = parsed
    else delete examples[group][type]
    setPending(true)
    try {
      await editorRequest(`/api/catalog/${service.id}/endpoints/${endpoint.id}`, { method: "PATCH", body: { action: "examples", examples, revision: service.revision } })
      router.refresh()
    } catch (error) { setError(error.message) } finally { setPending(false) }
  }
  return <ValidatedForm onSubmit={submit} className="grid gap-2 rounded-lg border p-3">
    <Label htmlFor={id}>Contoh payload manual (JSON)</Label>
    <Textarea data-json="any" id={id} value={value} onChange={event => setValue(event.target.value)} rows={7} maxLength={100000} className="font-mono text-xs" />
    <p className="text-xs text-muted-foreground">Tetap tersimpan saat sinkronisasi dan terlihat oleh pembaca layanan. Kosongkan lalu simpan untuk kembali ke contoh OpenAPI. Gunakan data contoh tanpa rahasia.</p>
    <Button type="submit" disabled={pending} className="justify-self-start">{pending ? "Menyimpan…" : "Simpan contoh"}</Button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </ValidatedForm>
}
