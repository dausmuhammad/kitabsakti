"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog"
import { editorRequest } from "@/lib/editor-request"
import { notify } from "@/lib/notify"

export function CatalogDelete({ service, endpoint }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const label = endpoint ? "Hapus endpoint" : "Hapus layanan"
  async function remove() {
    setPending(true); setError("")
    try {
      await editorRequest(`/api/catalog/${service.id}` + (endpoint ? `/endpoints/${endpoint.id}` : ""), { method: "DELETE", body: { revision: service.revision } })
      setOpen(false)
      notify(endpoint ? "Endpoint berhasil dihapus dari katalog." : "Layanan API berhasil dihapus.")
      router.replace(endpoint ? `/api-catalog/${service.id}` : "/api-catalog")
      router.refresh()
    } catch (error) { setError(error.message) } finally { setPending(false) }
  }
  return <AlertDialog open={open} onOpenChange={value => { if (!pending) { setOpen(value); setError("") } }}>
    <AlertDialogTrigger asChild><Button type="button" variant="outline" className="text-destructive hover:text-destructive">{label}</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{label} ini?</AlertDialogTitle><AlertDialogDescription>{endpoint ? "Endpoint beserta catatan tim dan contoh payloadnya akan dihapus permanen dari katalog." : "Layanan beserta seluruh endpoint, catatan tim, contoh payload, dan riwayat sinkronisasinya akan dihapus permanen. Sinkronisasi layanan ini juga dihentikan."} Penghapusan ini tidak mengubah atau menghentikan API yang didokumentasikan. Tindakan ini tidak dapat dibatalkan.</AlertDialogDescription></AlertDialogHeader>
      <p className="break-all rounded-lg border bg-muted/40 p-3 text-sm font-medium">{endpoint ? `${endpoint.method} ${endpoint.path}` : service.name}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <AlertDialogFooter><AlertDialogCancel disabled={pending}>Batal</AlertDialogCancel><Button type="button" variant="destructive" disabled={pending} onClick={remove}>{pending ? "Menghapus…" : label}</Button></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
}
