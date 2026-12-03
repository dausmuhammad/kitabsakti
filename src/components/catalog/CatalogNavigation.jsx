"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Button } from "@/components/ui/button"
import { HttpMethodBadge } from "@/components/common/HttpMethodBadge"
import { catalogTeamGroups } from "@/lib/catalog-teams"

export function CatalogNavigation({ services = [], service, endpoints = [], selectedId, currentTeam = "all" }) {
  const [filter, setFilter] = useState("")
  const [expanded, setExpanded] = useState({})
  const input = useRef(null)
  const helpId = useId()
  useEffect(() => {
    if (!service) return
    function focusFilter(event) {
      if (event.key !== "/" || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable], [role=dialog], [role=alertdialog], [role=combobox]")) return
      if (!input.current?.getClientRects().length) return
      event.preventDefault()
      input.current.focus()
    }
    window.addEventListener("keydown", focusFilter)
    return () => window.removeEventListener("keydown", focusFilter)
  }, [service])
  function handleKeys(event) {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const atInput = event.target === input.current
    const link = event.target.closest("a[data-endpoint-link]")
    if (!atInput && !link) return
    if (event.key === "Escape" && (filter || link)) {
      event.preventDefault(); event.stopPropagation()
      setFilter(""); input.current?.focus()
      return
    }
    if (!["ArrowDown", "ArrowUp", "Enter"].includes(event.key) || (!atInput && event.key === "Enter")) return
    const links = [...event.currentTarget.querySelectorAll("a[data-endpoint-link]")].filter(item => item.getClientRects().length)
    if (!links.length) return
    event.preventDefault(); event.stopPropagation()
    if (event.key === "Enter") links[0].click()
    else if (atInput) links.at(event.key === "ArrowDown" ? 0 : -1)?.focus()
    else {
      const index = links.indexOf(link) + (event.key === "ArrowDown" ? 1 : -1)
      if (index < 0) input.current?.focus()
      else links[Math.min(index, links.length - 1)]?.focus()
    }
  }
  const query = filter.trim().toLowerCase()
  const terms = query.split(/\s+/).filter(Boolean)
  const visibleEndpoints = endpoints.filter(endpoint => {
    const text = [endpoint.method, endpoint.path, endpoint.title, ...endpoint.tags].join(" ").toLowerCase()
    return terms.every(term => text.includes(term))
  })
  const groups = new Map()
  for (const endpoint of visibleEndpoints) {
    const tag = endpoint.tags[0] ?? "General"
    if (!groups.has(tag)) groups.set(tag, [])
    groups.get(tag).push(endpoint)
  }
  return <nav aria-label="Navigasi API Catalog" className="space-y-4" onKeyDown={handleKeys}>
    <Button asChild variant={currentTeam === "all" && !service ? "secondary" : "ghost"} className="w-full justify-start"><Link href="/api-catalog">Semua layanan</Link></Button>
    {service ? <>
      <h2 className="break-words px-2 text-sm font-medium">{service.name}</h2>
      <div className="space-y-2 py-2">
        <InputGroup>
          <InputGroupAddon><HugeiconsIcon icon={Search01Icon} aria-hidden="true" /></InputGroupAddon>
          <InputGroupInput ref={input} type="search" aria-label="Filter endpoint" aria-keyshortcuts="/" aria-describedby={helpId} placeholder="Cari endpoint…" value={filter} onChange={event => setFilter(event.target.value)} />
        </InputGroup>
        <p id={helpId} className="px-2 text-xs text-muted-foreground">/ Cari · ↑ ↓ Pilih · Enter Buka · Esc Hapus filter</p>
        {query && <p role="status" className="px-2 text-xs text-muted-foreground">{visibleEndpoints.length} dari {endpoints.length} endpoint</p>}
      </div>
      {!visibleEndpoints.length && <p className="px-2 text-sm text-muted-foreground">{query ? "Endpoint tidak ditemukan. Coba path, nama, method, atau controller lain." : "Belum ada endpoint."}</p>}
      {[...groups].map(([tag,items]) => <Collapsible key={tag} open={query ? true : expanded[tag] ?? true} onOpenChange={open => { if (!query) setExpanded(previous => ({...previous,[tag]:open})) }} className="space-y-1"><CollapsibleTrigger asChild><Button variant="ghost" size="sm" className="group/disclosure h-auto min-h-9 w-full justify-start text-left"><HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" className="shrink-0 transition-transform group-data-[state=open]/disclosure:rotate-90" /><span className="min-w-0 truncate text-sm text-muted-foreground" title={tag}>{tag}</span><span className="ml-auto text-xs text-muted-foreground">{items.length}</span></Button></CollapsibleTrigger><CollapsibleContent><ul className="space-y-1">{items.map(endpoint => <li key={endpoint.id}><Button asChild variant={endpoint.id === selectedId ? "secondary" : "ghost"} className={"h-auto min-h-11 w-full items-start justify-start gap-2 whitespace-normal border-l-2 px-2 py-2.5 text-left " + (endpoint.id === selectedId ? "border-l-primary" : "border-l-transparent")}><Link data-endpoint-link href={`/api-catalog/${service.id}?endpoint=${endpoint.id}`} aria-current={endpoint.id === selectedId ? "page" : undefined}><HttpMethodBadge method={endpoint.method} className="text-xs" /><span className="min-w-0 break-all text-sm leading-relaxed">{endpoint.path}<span className="block text-xs text-muted-foreground">{endpoint.source === "manual" ? "Ditambahkan langsung" : "Dari OpenAPI"}{endpoint.missing ? " · Tidak ditemukan di sumber" : ""}</span></span></Link></Button></li>)}</ul></CollapsibleContent></Collapsible>)}

    </> : catalogTeamGroups(services).filter(team => team.code || team.services.length).map(team => <section key={team.code} className="space-y-1"><Button asChild variant={currentTeam === (team.code || "unassigned") ? "secondary" : "ghost"} className="w-full justify-start"><Link href={`/api-catalog?team=${team.code || "unassigned"}`}>{team.code || team.name}<span className="ml-auto text-xs text-muted-foreground">{team.services.length}</span></Link></Button><ul className="space-y-1 pl-3">{team.services.map(item => <li key={item.id}><Button asChild variant="ghost" className="h-auto min-h-9 w-full justify-start whitespace-normal text-left"><Link href={"/api-catalog/"+item.id}>{item.name}</Link></Button></li>)}</ul></section>)}
  </nav>
}
