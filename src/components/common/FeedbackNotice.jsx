"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"

export function FeedbackNotice() {
  const [message, setMessage] = useState("")
  useEffect(() => {
    let timer
    function show(event) {
      clearTimeout(timer)
      setMessage(event.detail)
      timer = setTimeout(() => setMessage(""), 6000)
    }
    window.addEventListener("kitabsakti:notice", show)
    return () => { clearTimeout(timer); window.removeEventListener("kitabsakti:notice", show) }
  }, [])
  return <div role="status" aria-live="polite" aria-atomic="true" className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] sm:left-auto sm:w-96">{message && <div className="pointer-events-auto flex items-start gap-3 rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg"><p className="min-w-0 flex-1 text-sm leading-relaxed">{message}</p><Button type="button" variant="ghost" size="sm" aria-label="Tutup notifikasi" onClick={() => setMessage("")}>Tutup</Button></div>}</div>
}
