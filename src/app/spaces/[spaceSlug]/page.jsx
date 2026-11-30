import Link from "next/link"
import { notFound } from "next/navigation"
import { WorkspaceShell } from "@/components/layout/WorkspaceShell"
import { getWorkspace } from "@/lib/documents"
import { buildPageTree, pageHref } from "@/lib/tree-helpers"

export default async function SpacePage({ params }) {
  const { spaceSlug } = await params
  const { session, spaces, space, pages, publicGroups } = await getWorkspace(spaceSlug)
  if (!space) notFound()

  const tree = buildPageTree(pages)

  return (
    <WorkspaceShell spaces={spaces} space={space} tree={tree} account={session?.user} publicGroups={publicGroups}>
      <h1 className="mb-4 text-3xl font-semibold tracking-tight">{space.name}</h1>
      {space.description && <p className="mb-4">{space.description}</p>}
      {tree.length ? (
        <ul className="flex flex-col gap-2">
          {tree.map(page => (
            <li key={page.id}>
              <Link className="break-words text-primary underline-offset-4 hover:underline" href={pageHref(space.slug, page.slug)}>
                {page.title}
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="text-muted-foreground">Belum ada halaman di ruang ini.</p>}
    </WorkspaceShell>
  )
}
