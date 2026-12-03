"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { editorRequest } from "@/lib/editor-request"

const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })

export function RevisionHistorySheet({ endpoint, onRestore, onClose }) {
  const [revisions, setRevisions] = useState(null)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  useEffect(() => {
    let active = true
    editorRequest(endpoint).then(data => {
      if (active) setRevisions(data)
    }).catch(error => {
      if (active) setError(error.message)
    })
    return () => { active = false }
  }, [endpoint])

  async function restore(id) {
    setPending(true)
    setError("")
    try {
      await onRestore(id)
      onClose()
    } catch (error) {
      setError(error.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <Sheet open onOpenChange={value => { if (!value && !pending) onClose() }}>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Riwayat revisi</SheetTitle>
          <SheetDescription>Pilih revisi untuk memulihkan judul dan isi halaman. Versi saat ini tetap disimpan dalam riwayat.</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 overflow-y-auto px-4 pb-4">
          {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}
          {!error && !revisions && <p className="text-sm text-muted-foreground">Memuat revisi…</p>}
          {revisions?.length === 0 && <p className="text-sm text-muted-foreground">Belum ada revisi tersimpan untuk halaman ini.</p>}
          {revisions?.length > 0 && (
            <ul className="divide-y">
              {revisions.map(revision => (
                <li key={revision.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium">{revision.title}</p>
                    <p className="text-xs text-muted-foreground">{dateFormat.format(new Date(revision.created_at))} · {revision.saved_by}</p>
                  </div>
                  <Button size="sm" variant="outline" disabled={pending} onClick={() => restore(revision.id)}>Pulihkan revisi</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
