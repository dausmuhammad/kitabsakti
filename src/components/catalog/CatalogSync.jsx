"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { HttpMethodBadge } from "@/components/common/HttpMethodBadge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { editorRequest } from "@/lib/editor-request"
import { notify } from "@/lib/notify"

const labels = { added:"Baru",updated:"Diperbarui",missing:"Tidak ditemukan di OpenAPI terbaru",conflict:"Perlu ditinjau",unchanged:"Tidak berubah" }
export function CatalogSync({ service, pendingRunId }) {
  const router = useRouter()
  const [review,setReview] = useState(null)
  const [choices,setChoices] = useState({})
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState("")
  const url = `/api/catalog/${service.id}/sync`
  async function prepare(runId) {
    setBusy(true);setError("")
    try {
      const result = await editorRequest(runId ? url + "?runId=" + runId : url, {method:runId ? "GET" : "POST"})
      setChoices({});setReview(result)
    } catch(error) {setError(error.message)} finally {setBusy(false)}
  }
  async function apply() {
    setBusy(true);setError("")
    try {
      await editorRequest(url,{method:"PATCH",body:{runId:review.id,choices}})
      setReview(null);notify("Sinkronisasi selesai. Perubahan diterapkan sesuai pilihan Anda.");router.refresh()
    } catch(error) {setError(error.message)} finally {setBusy(false)}
  }
  const conflicts = review?.changes.filter(change => change.kind === "conflict") ?? []
  return <div className="space-y-2">
    <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => prepare()} disabled={busy || !service.source_url}>{busy ? "Mengambil OpenAPI…" : "Sinkronkan OpenAPI"}</Button>{pendingRunId && <Button variant="secondary" disabled={busy} onClick={() => prepare(pendingRunId)}>Tinjau perubahan</Button>}</div>
    {error && !review && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Dialog open={Boolean(review)} onOpenChange={value => {if(!value && !busy) setReview(null)}}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>Tinjau hasil sinkronisasi</DialogTitle><DialogDescription>Periksa perubahan dari OpenAPI sebelum menerapkannya. Endpoint yang tidak lagi ditemukan tetap disimpan. Jika ada konflik, pilih versi yang ingin dipertahankan.</DialogDescription></DialogHeader>
        {review && <>
          <p className="text-sm text-muted-foreground">{review.changes.filter(change => change.kind === "unchanged").length} endpoint tidak berubah.</p>
          {review.changes.filter(change => change.kind !== "unchanged").map(change => <section key={change.key} className="space-y-3 border-t pt-4">
            <div className="flex flex-wrap items-center gap-2"><Badge variant="outline">{labels[change.kind]}</Badge><HttpMethodBadge method={(change.incoming ?? change.previous).method} /><code className="break-all text-xs">{(change.incoming ?? change.previous).path}</code></div>
            {change.kind === "conflict" ? <div className="grid gap-3 sm:grid-cols-2">{["manual","openapi"].map(source => <div key={source} className="min-w-0 space-y-2 rounded-lg border p-3">
              <p className="font-medium">{source === "manual" ? "Versi di katalog" : "Versi OpenAPI"}</p>
              <p className="text-sm">{(source === "manual" ? change.previous : change.incoming).title}</p>
              <pre className="max-h-48 overflow-auto rounded bg-muted p-2 text-xs">{JSON.stringify((source === "manual" ? change.previous : change.incoming).definition,null,2)}</pre>
              <Button type="button" variant={choices[change.key] === source ? "default" : "outline"} aria-pressed={choices[change.key] === source} onClick={() => setChoices(previous => ({...previous,[change.key]:source}))}>{source === "manual" ? "Pertahankan versi katalog" : "Gunakan OpenAPI"}</Button>
            </div>)}</div> : <p className="text-sm text-muted-foreground">{change.incoming?.title ?? change.previous?.title}</p>}
            {change.kind === "updated" && <details><summary className="cursor-pointer text-sm">Bandingkan perubahan</summary><div className="grid gap-2 sm:grid-cols-2">{[change.previous,change.incoming].map((item,index) => <pre key={index} className="max-h-48 overflow-auto rounded bg-muted p-2 text-xs">{JSON.stringify(item.definition,null,2)}</pre>)}</div></details>}
          </section>)}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button disabled={busy || conflicts.some(change => !choices[change.key])} onClick={apply}>{busy ? "Menerapkan…" : "Terapkan perubahan"}</Button>
        </>}
      </DialogContent>
    </Dialog>
  </div>
}
