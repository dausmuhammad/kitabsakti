"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowDown01Icon, ArrowRight01Icon, Search01Icon, SidebarLeftIcon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { AdminManageDialog } from "@/components/modals/AdminManageDialog"
import { CreatePageModal } from "@/components/modals/CreatePageModal"
import { PageTree } from "./PageTree"
import { spaceHref } from "@/lib/tree-helpers"

function SpaceName({ space }) {
  return <>{space.icon && <span aria-hidden="true">{space.icon} </span>}{space.name}</>
}

export function SpaceSwitcher({ spaces, space }) {
  const [open, setOpen] = useState(false)
  if (!spaces.length) return null
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" className="min-w-0 max-w-40">
          <span className="truncate">{space ? <SpaceName space={space} /> : "Pilih ruang"}</span>
          <HugeiconsIcon icon={ArrowDown01Icon} data-icon="inline-end" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-56 flex-col gap-1 p-2">
        {spaces.map(item => (
          <Button key={item.id} asChild variant={item.id === space?.id ? "secondary" : "ghost"} className="justify-start">
            <Link href={spaceHref(item.slug)} onClick={() => setOpen(false)}><span className="min-w-0 truncate"><SpaceName space={item} /></span></Link>
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  )
}

const publicGroupsKey = "kitabsakti:public-sidebar-groups"

function subscribeToPublicGroups(listener) {
  window.addEventListener(publicGroupsKey, listener)
  return () => window.removeEventListener(publicGroupsKey, listener)
}

function readPublicGroups() {
  return sessionStorage.getItem(publicGroupsKey) ?? "{}"
}

function filterTree(tree, query) {
  return tree.flatMap(page => {
    const children = filterTree(page.children, query)
    return children.length || page.title.toLowerCase().includes(query) ? [{ ...page, children }] : []
  })
}

function PublicSpaceTree({ groups, space, trail, currentSlug, onNavigate }) {
  const preferences = JSON.parse(useSyncExternalStore(subscribeToPublicGroups, readPublicGroups, () => "{}"))
  const [filter, setFilter] = useState("")
  const input = useRef(null)
  const query = filter.trim().toLowerCase()
  const visibleGroups = query ? groups.map(group => ({
    ...group,
    tree: group.space.name.toLowerCase().includes(query) ? group.tree : filterTree(group.tree, query),
  })).filter(group => group.tree.length) : groups

  useEffect(() => {
    function focusFilter(event) {
      if (event.key !== "/" || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof Element) {
        if (event.target.closest("input, textarea, select, [contenteditable]")) return
        if (event.target.closest('[role="dialog"]') && !event.target.closest("[data-public-filter]")) return
      }
      if (!input.current?.getClientRects().length) return
      event.preventDefault()
      input.current.focus()
    }
    window.addEventListener("keydown", focusFilter)
    return () => window.removeEventListener("keydown", focusFilter)
  }, [])

  function handleKeys(event) {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const atInput = event.target === input.current
    const link = event.target.closest("a[href]")
    if (event.key === "Escape" && filter && (atInput || link)) {
      event.preventDefault()
      setFilter("")
      input.current?.focus()
      return
    }
    if (!atInput && !link) return
    if (!["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) return
    if (!atInput && event.key === "Enter") return
    const results = [...event.currentTarget.querySelectorAll("a[href]")].filter(item => item.getClientRects().length)
    if (!results.length) return
    event.preventDefault()
    if (event.key === "Enter") results[0].click()
    else if (atInput) results.at(event.key === "ArrowDown" ? 0 : -1)?.focus()
    else {
      const index = results.indexOf(link) + (event.key === "ArrowDown" ? 1 : -1)
      if (index < 0) input.current?.focus()
      else results[index]?.focus()
    }
  }

  return (
    <div className="flex flex-col gap-1" data-public-filter={Boolean(filter)} onKeyDown={handleKeys}>
      <InputGroup className="mb-2 h-8">
        <InputGroupAddon><HugeiconsIcon icon={Search01Icon} aria-hidden="true" /></InputGroupAddon>
        <InputGroupInput ref={input} type="search" aria-label="Filter menu dokumentasi" aria-keyshortcuts="/"
          placeholder="Filter menu…" value={filter} onChange={event => setFilter(event.target.value)} />
        <InputGroupAddon align="inline-end" className="hidden lg:flex"><kbd aria-hidden="true" className="border px-1 text-xs">/</kbd></InputGroupAddon>
      </InputGroup>
      {!visibleGroups.length && <p role="status" className="px-2 py-2 text-sm text-muted-foreground">Tidak ada menu yang cocok.</p>}
      {visibleGroups.map(group => {
        const active = group.space.id === space?.id
        return (
          <Collapsible key={group.space.id + ":" + query} defaultOpen={Boolean(query)}
            open={query ? undefined : preferences[group.space.id] ?? (!space || active)}
            onOpenChange={open => {
              if (query) return
              const saved = JSON.parse(readPublicGroups())
              sessionStorage.setItem(publicGroupsKey, JSON.stringify({ ...saved, [group.space.id]: open }))
              window.dispatchEvent(new Event(publicGroupsKey))
            }}>
            <CollapsibleTrigger asChild>
              <Button size="sm" variant="ghost" className="group/disclosure w-full min-w-0 justify-start gap-2 px-1.5">
                <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true"
                  className="transition-transform group-data-[state=open]/disclosure:rotate-90" />
                <span className="min-w-0 truncate"><SpaceName space={group.space} /></span>
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pb-2">
              <PageTree tree={group.tree} space={group.space} trail={active ? trail : []} currentSlug={active ? currentSlug : undefined}
                onNavigate={onNavigate} showHeading={false} expandMatches={Boolean(query)} />
            </CollapsibleContent>
          </Collapsible>
        )
      })}
    </div>
  )
}

export function MobileNavigation({ spaces, space, tree, trail, currentSlug, role, publicGroups }) {
  const [open, setOpen] = useState(false)
  if (!spaces.length && role !== "admin") return null
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Buka navigasi" className="lg:hidden">
          <HugeiconsIcon icon={SidebarLeftIcon} />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="data-[side=left]:w-64 data-[side=left]:max-w-[85vw]"
        onEscapeKeyDown={event => {
          const focused = document.activeElement
          if (focused?.matches("input, a[href]") && focused.closest('[data-public-filter="true"]')) event.preventDefault()
        }}>
        <SheetHeader>
          <SheetTitle>Dokumentasi</SheetTitle>
          <SheetDescription>{role ? "Pilih ruang atau halaman." : "Halaman dikelompokkan berdasarkan ruang."}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-3 pb-4">
          {role && <nav aria-label="Ruang" className="flex flex-col gap-1">
            {spaces.map(item => (
              <Button key={item.id} variant={item.id === space?.id ? "secondary" : "ghost"} asChild className="justify-start">
                <Link href={spaceHref(item.slug)} onClick={() => setOpen(false)}><span className="min-w-0 truncate"><SpaceName space={item} /></span></Link>
              </Button>
            ))}
          </nav>}
          {!!publicGroups?.length && <PublicSpaceTree groups={publicGroups} space={space} trail={trail} currentSlug={currentSlug} onNavigate={() => setOpen(false)} />}
          {role === "admin" && <AdminManageDialog currentSpaceId={space?.id} />}
          {role && space && <CreatePageModal spaceId={space.id} onNavigate={() => setOpen(false)} />}
          {role && space && <PageTree key={currentSlug ?? space.slug} tree={tree} space={space} trail={trail} currentSlug={currentSlug} onNavigate={() => setOpen(false)} />}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function LeftSidebar({ tree, space, trail, currentSlug, role, publicGroups }) {
  if (!space && role !== "admin" && !publicGroups?.length) return null
  return (
    <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 overflow-x-hidden overflow-y-auto border-e bg-sidebar px-2 py-6 lg:group-data-[sidebar=open]/workspace:block" id="desktop-page-tree">
      {role === "admin" && <div className="mb-4"><AdminManageDialog currentSpaceId={space?.id} /></div>}
      {role && space && <div className="mb-4"><CreatePageModal spaceId={space.id} /></div>}
      {!!publicGroups?.length && <PublicSpaceTree groups={publicGroups} space={space} trail={trail} currentSlug={currentSlug} />}
      {role && space && <PageTree key={currentSlug ?? space.slug} tree={tree} space={space} trail={trail} currentSlug={currentSlug} />}
    </aside>
  )
}
