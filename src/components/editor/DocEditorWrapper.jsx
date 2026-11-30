"use client"

import dynamic from "next/dynamic"

export const DocEditorWrapper = dynamic(() => import("./BlockNoteCanvas"), {
  ssr: false,
  loading: () => <p className="py-4 text-sm text-muted-foreground">Memuat dokumen…</p>,
})
