"use client"

import { PageTreeItem } from "./PageTreeItem"

export function PageTree({ tree, space, trail, currentSlug, onNavigate, showHeading = true, expandMatches = false }) {
  return (
    <nav aria-label={showHeading ? "Halaman" : "Halaman " + space.name} className="min-w-0">
      {showHeading && <h2 className="mb-2 px-2 text-sm font-medium">Halaman</h2>}
      {tree.length ? (
        <ul>
          {tree.map(page => (
            <PageTreeItem key={page.id} page={page} spaceSlug={space.slug} trail={trail} currentSlug={currentSlug} onNavigate={onNavigate} expandMatches={expandMatches} />
          ))}
        </ul>
      ) : <p className="px-2 text-sm text-muted-foreground">Ruang ini belum memiliki halaman yang dapat Anda akses.</p>}
    </nav>
  )
}
