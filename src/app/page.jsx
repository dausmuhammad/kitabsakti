import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { File01Icon } from "@hugeicons/core-free-icons"
import { WorkspaceShell } from "@/components/layout/WorkspaceShell"
import { Button } from "@/components/ui/button"
import { getWorkspace } from "@/lib/documents"
import { pageHref, spaceHref } from "@/lib/tree-helpers"

function* listDocuments(tree) {
  for (const page of tree) {
    yield page
    yield* listDocuments(page.children)
  }
}

export default async function Home() {
  const { session, spaces, publicGroups } = await getWorkspace()
  return (
    <WorkspaceShell spaces={spaces} account={session?.user} publicGroups={publicGroups}>
      <h1 className="mb-5 text-3xl font-semibold tracking-tight">Dokumentasi</h1>
      {spaces.length === 0 && <p className="text-muted-foreground">Belum ada dokumentasi yang bisa dibuka.</p>}
      {spaces.length > 0 && session && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {spaces.map(space => (
            <li key={space.id}>
              <Button asChild variant="outline" className="h-auto w-full justify-start whitespace-normal py-4">
                <Link href={spaceHref(space.slug)}>{space.icon && <span aria-hidden="true">{space.icon}</span>}{space.name}</Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {!!publicGroups?.length && (
        <div className="flex flex-col gap-7">
          {publicGroups.map(({ space, tree }) => (
            <section key={space.id} aria-labelledby={"space-" + space.id} className="flex min-w-0 flex-col gap-3">
              <h2 id={"space-" + space.id} className="break-words text-lg font-semibold tracking-tight">
                {space.icon && <span aria-hidden="true">{space.icon} </span>}{space.name}
              </h2>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {[...listDocuments(tree)].map(page => (
                  <li key={page.id} className="min-w-0">
                    <Button asChild variant="outline" className="h-full min-h-12 w-full items-start justify-start whitespace-normal px-3 py-2.5 text-left text-sm leading-snug">
                      <Link href={pageHref(space.slug, page.slug)} title={page.title}>
                        <HugeiconsIcon icon={File01Icon} aria-hidden="true" className="mt-0.5" />
                        <span className="line-clamp-2 min-w-0 break-words">{page.title}</span>
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </WorkspaceShell>
  )
}
