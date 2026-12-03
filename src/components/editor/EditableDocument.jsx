"use client"

import { useCallback, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { HugeiconsIcon } from "@hugeicons/react"
import { MoreHorizontalIcon } from "@hugeicons/core-free-icons"
import { CreatePageModal } from "@/components/modals/CreatePageModal"
import { RevisionHistorySheet } from "@/components/modals/RevisionHistorySheet"
import { usePageDraft } from "@/hooks/use-page-draft"
import { editorRequest } from "@/lib/editor-request"
import { notify } from "@/lib/notify"
import { extractToc } from "@/lib/toc-extractor"
import { DocEditorWrapper } from "./DocEditorWrapper"

export function EditableDocument({ page, spaceId, isAdmin, metadata }) {
  const router = useRouter()
  const endpoint = "/api/pages/" + page.id
  const [title, setTitle] = useState(page.title)
  const [status, setStatus] = useState(page.status)
  const [canvas, setCanvas] = useState({ blocks: page.content_json, revision: 0 })
  const [headings, setHeadings] = useState(() => extractToc(page.content_json))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [action, setAction] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const actionButton = useRef(null)
  function openAction(value) {
    setError("")
    setAction(value)
    setMenuOpen(false)
  }
  function closeAction() {
    setAction(null)
    requestAnimationFrame(() => actionButton.current?.focus())
  }
  const refresh = useCallback(() => router.refresh(), [router])
  const { state, queue, flush, version } = usePageDraft(endpoint, page.version, refresh)

  function editBlocks(blocks) {
    setHeadings(extractToc(blocks))
    queue({ blocks })
  }

  const uploadFile = useCallback(async file => {
    const data = new FormData()
    data.set("pageId", page.id)
    data.set("file", file)
    try {
      return (await editorRequest("/api/upload", { method: "POST", body: data })).url
    } catch (error) {
      setError(error.message)
      throw error
    }
  }, [page.id])

  async function perform(operation) {
    setBusy(true)
    setError("")
    try {
      await flush()
      await operation()
    } finally {
      setBusy(false)
    }
  }

  async function changeStatus() {
    try {
      await perform(async () => {
        const nextStatus = status === "published" ? "draft" : "published"
        const result = await editorRequest(endpoint, { method: "PATCH", body: { version: version.current, status: nextStatus } })
        version.current = result.version
        setStatus(result.status)
        notify(result.status === "published" ? "Halaman berhasil diterbitkan." : "Halaman dikembalikan ke draf.")
        refresh()
      })
    } catch (error) {
      setError(error.message)
    }
  }

  async function restore(revisionId) {
    await perform(async () => {
      const result = await editorRequest(endpoint + "/revisions", {
        method: "POST", body: { version: version.current, revisionId },
      })
      version.current = result.version
      notify("Revisi halaman dipulihkan.")
      setTitle(result.title)
      setHeadings(extractToc(result.blocks))
      setCanvas(previous => ({ blocks: result.blocks, revision: previous.revision + 1 }))
      refresh()
    })
  }

  async function remove() {
    try {
      await perform(async () => {
        const { href } = await editorRequest(endpoint, { method: "DELETE", body: { version: version.current } })
        setAction(null)
        router.push(href)
        refresh()
      })
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <article className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        <Badge variant="outline">{status === "published" ? "Terbit" : "Draf"}</Badge>
        <span className="mr-auto text-sm text-muted-foreground" role="status">{state.label}</span>
        <Button onClick={changeStatus} disabled={busy || !title.trim()}>
          {status === "published" ? "Jadikan draf" : "Terbitkan"}
        </Button>
        <Popover open={menuOpen} onOpenChange={setMenuOpen}>
          <PopoverTrigger asChild>
            <Button ref={actionButton} size="icon" variant="outline" aria-label="Tindakan halaman" disabled={busy}>
              <HugeiconsIcon icon={MoreHorizontalIcon} />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="flex w-48 flex-col gap-1 p-1.5"
            onCloseAutoFocus={event => { if (action) event.preventDefault() }}>
            <Button variant="ghost" className="justify-start" onClick={() => openAction("history")}>Riwayat</Button>
            <Button variant="ghost" className="justify-start" onClick={() => openAction("create")}>Tambah subhalaman</Button>
            {isAdmin && <Button variant="ghost" className="justify-start text-destructive" onClick={() => openAction("delete")}>Hapus halaman</Button>}
          </PopoverContent>
        </Popover>
        {action === "history" && <RevisionHistorySheet endpoint={endpoint + "/revisions"} onRestore={restore} onClose={closeAction} />}
        {action === "create" && <CreatePageModal spaceId={spaceId} parentId={page.id} onClose={closeAction} />}
        {isAdmin && action === "delete" && (
          <AlertDialog open onOpenChange={value => {
            if (!value && !busy) {
              closeAction()
              setError("")
            }
          }}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Hapus halaman ini?</AlertDialogTitle>
                <AlertDialogDescription>Halaman, gambar, dan revisinya akan dihapus permanen.</AlertDialogDescription>
              </AlertDialogHeader>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <AlertDialogFooter>
                <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
                <Button variant="destructive" disabled={busy} onClick={remove}>Hapus permanen</Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
      {(state.error || (action !== "delete" && error)) && <p role="alert" className="text-sm text-destructive">{state.error || error}</p>}
      {state.error && <Button variant="outline" className="self-start" onClick={() => { void flush().catch(() => {}) }}>Coba simpan lagi</Button>}
      <div>
        <Label required htmlFor="document-title" className="mb-2">Judul halaman</Label>
        <Input id="document-title" value={title} required maxLength={200} disabled={busy}
          className="h-auto border-transparent px-0 text-3xl font-semibold tracking-tight shadow-none md:text-4xl"
          aria-invalid={!title.trim()}
          aria-describedby={!title.trim() ? "document-title-error" : undefined}
          onChange={event => {
            setTitle(event.target.value)
            if (event.target.value.trim()) queue({ title: event.target.value })
          }} />
        {!title.trim() && <p id="document-title-error" className="mt-2 text-sm text-destructive">Judul halaman wajib diisi.</p>}
      </div>
      <p className="text-sm text-muted-foreground">{metadata}</p>
      <DocEditorWrapper key={canvas.revision} blocks={canvas.blocks} headings={headings}
        editable={!busy} onChange={editBlocks} uploadFile={uploadFile} />
    </article>
  )
}
