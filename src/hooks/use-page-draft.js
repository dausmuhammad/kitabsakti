"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { editorRequest } from "@/lib/editor-request"

export function usePageDraft(endpoint, initialVersion, onSaved) {
  const version = useRef(initialVersion)
  const queued = useRef({})
  const inFlight = useRef(null)
  const timer = useRef(null)
  const mounted = useRef(false)
  const [state, setState] = useState({ label: "Tersimpan", error: "" })

  const flush = useCallback(function flush() {
    clearTimeout(timer.current)
    if (inFlight.current) return inFlight.current.then(flush)
    const patch = queued.current
    if (!Object.keys(patch).length) return Promise.resolve()
    queued.current = {}
    setState({ label: "Menyimpan…", error: "" })
    inFlight.current = editorRequest(endpoint, { method: "PATCH", body: { ...patch, version: version.current } })
      .then(result => {
        version.current = result.version
        setState({ label: Object.keys(queued.current).length ? "Mengedit" : "Tersimpan", error: "" })
        if (mounted.current) onSaved()
      })
      .catch(error => {
        queued.current = { ...patch, ...queued.current }
        setState({ label: "Belum tersimpan", error: error.message })
        throw error
      })
      .finally(() => { inFlight.current = null })
    return inFlight.current.then(flush)
  }, [endpoint, onSaved])

  const queue = useCallback(patch => {
    Object.assign(queued.current, patch)
    setState({ label: "Mengedit", error: "" })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { void flush().catch(() => {}) }, 1200)
  }, [flush])

  useEffect(() => {
    mounted.current = true
    function warn(event) {
      if (!inFlight.current && !Object.keys(queued.current).length) return
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener("beforeunload", warn)
    return () => {
      mounted.current = false
      window.removeEventListener("beforeunload", warn)
      if (timer.current) clearTimeout(timer.current)
      if (Object.keys(queued.current).length) void flush().catch(() => {})
    }
  }, [flush])

  return { state, queue, flush, version }
}
