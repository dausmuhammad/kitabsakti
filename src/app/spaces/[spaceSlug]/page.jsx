import Link from "next/link"
import { notFound } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { File01Icon } from "@hugeicons/core-free-icons"
import { WorkspaceShell } from "@/components/layout/WorkspaceShell"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { getWorkspace } from "@/lib/documents"
import { buildPageTree, pageHref } from "@/lib/tree-helpers"

export default async function SpacePage({ params }) {
  const { spaceSlug } = await params
  const { session, spaces, space, pages, pageGroups } = await getWorkspace(spaceSlug)
  if (!space) notFound()

  const tree = buildPageTree(pages)

  return (
    <WorkspaceShell spaces={spaces} space={space} tree={tree} account={session?.user} pageGroups={pageGroups}>
      <h1 className="mb-4 text-3xl font-semibold tracking-tight">{space.name}</h1>
      {space.description && <p className="mb-4">{space.description}</p>}
      {tree.length ? (
        <ul className="grid auto-rows-fr grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {tree.map(page => (
            <li key={page.id} className="min-w-0">
              <Button asChild variant="outline" className="h-full min-h-16 w-full items-start justify-start whitespace-normal px-3 py-3 text-left text-sm leading-snug">
                <Link href={pageHref(space.slug, page.slug)} title={page.title}>
                  <HugeiconsIcon icon={File01Icon} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span className="flex min-w-0 flex-col items-start gap-1">
                    <span className="line-clamp-2 min-w-0 break-words">{page.title}</span>
                    {page.status === "draft" && <Badge variant="outline">Draf</Badge>}
                  </span>
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      ) : <p className="text-muted-foreground">Belum ada halaman di ruang ini.</p>}
    </WorkspaceShell>
  )
}
