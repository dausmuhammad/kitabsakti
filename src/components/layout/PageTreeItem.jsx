"use client"

import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon, File01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { pageHref } from "@/lib/tree-helpers"

export function PageTreeItem({ page, spaceSlug, trail, currentSlug, onNavigate, depth = 0, expandMatches = false }) {
  const current = page.slug === currentSlug
  return (
    <li>
      <Collapsible defaultOpen={expandMatches || trail.includes(page.slug)}>
        <div className="flex min-w-0 items-start gap-0.5">
          {page.children.length > 0 ? (
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="icon-xs" aria-label={"Subhalaman " + page.title} className="group/disclosure mt-1 shrink-0">
                <HugeiconsIcon icon={ArrowRight01Icon} className="transition-transform group-data-[state=open]/disclosure:rotate-90" />
              </Button>
            </CollapsibleTrigger>
          ) : <span className="size-6 shrink-0" aria-hidden="true" />}
          <Button asChild size="sm" variant="ghost"
            className="h-auto min-h-8 min-w-0 flex-1 items-start justify-start gap-1.5 whitespace-normal border-s-2 px-1.5 py-1.5 text-left leading-snug hover:bg-accent hover:ring-1 hover:ring-inset hover:ring-border aria-[current=page]:border-s-primary aria-[current=page]:bg-secondary">
            <Link href={pageHref(spaceSlug, page.slug)} title={page.title} aria-current={current ? "page" : undefined} onClick={onNavigate}>
              <HugeiconsIcon icon={File01Icon} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span className="line-clamp-2 min-w-0 break-words">{page.title}</span>
              {page.status === "draft" && <span className="ml-auto shrink-0 text-xs text-muted-foreground">Draf</span>}
            </Link>
          </Button>
        </div>
        {page.children.length > 0 && (
          <CollapsibleContent asChild>
            <ul className={depth < 4 ? "ms-2 border-s ps-1" : undefined}>
              {page.children.map(child => (
                <PageTreeItem key={child.id} page={child} spaceSlug={spaceSlug} trail={trail} currentSlug={currentSlug} onNavigate={onNavigate} depth={depth + 1} expandMatches={expandMatches} />
              ))}
            </ul>
          </CollapsibleContent>
        )}
      </Collapsible>
    </li>
  )
}
