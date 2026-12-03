"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Search01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import {
  Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command"
import { useKeyboardShortcut } from "@/hooks/use-keyboard-shortcut"

export function SearchCommandDialog() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [response, setResponse] = useState(null)
  const openSearch = useCallback(() => setOpen(true), [])
  useKeyboardShortcut("k", openSearch)

  useEffect(() => {
    if (!open || !query.trim()) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const result = await fetch("/api/search?q=" + encodeURIComponent(query), { signal: controller.signal })
        if (!result.ok) throw new Error("Search unavailable")
        const pages = await result.json()
        if (!controller.signal.aborted) setResponse({ query, pages })
      } catch {
        if (!controller.signal.aborted) setResponse({ query, error: true })
      }
    }, 200)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [open, query])

  const current = response?.query === query ? response : null
  return (
    <>
      <Button variant="outline" size="icon" onClick={openSearch} aria-label="Cari dokumentasi atau API" className="gap-2 md:w-60 md:justify-start md:px-3 lg:w-72">
        <HugeiconsIcon icon={Search01Icon} data-icon="inline-start" />
        <span className="hidden min-w-0 flex-1 truncate text-left md:inline">Cari dokumentasi atau API</span>
        <kbd className="ml-auto hidden shrink-0 text-xs text-muted-foreground lg:inline">⌘/Ctrl K</kbd>
        <span className="sr-only md:hidden">Cari dokumentasi atau API</span>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={value => {
          setOpen(value)
          if (!value) {
            setQuery("")
            setResponse(null)
          }
        }}
        title="Cari dokumentasi atau API"
        description="Cari halaman dokumentasi atau endpoint API."
      >
        <Command shouldFilter={false}>
          <CommandInput placeholder="Cari halaman, layanan, atau endpoint…" value={query} onValueChange={setQuery} maxLength={200} />
          <CommandList>
            <CommandEmpty>
              {!query.trim() ? "Masukkan judul halaman, nama layanan, atau path endpoint." :
                !current ? "Mencari…" :
                current.error ? "Pencarian belum berhasil. Silakan coba lagi." : "Tidak ada hasil. Coba kata kunci lain."}
            </CommandEmpty>
            {[{label:"Dokumentasi",api:false},{label:"API Catalog",api:true}].map(group => {
              const results = current?.pages?.filter(page => page.href.startsWith("/api-catalog/") === group.api) ?? []
              return results.length > 0 && <CommandGroup key={group.label} heading={group.label}>
                {results.map(page => (
                  <CommandItem key={page.href} value={page.href} onSelect={() => {
                    setOpen(false)
                    setQuery("")
                    setResponse(null)
                    router.push(page.href)
                  }}>
                    <span className="min-w-0 truncate">{page.title}</span>
                    <span className="ml-auto truncate text-xs text-muted-foreground">{page.space}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            })}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
