import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { File01Icon } from "@hugeicons/core-free-icons"
import { WorkspaceShell } from "@/components/layout/WorkspaceShell"
import { getWorkspace } from "@/lib/documents"
import { spaceHref } from "@/lib/tree-helpers"

function countPages(tree) { return tree.reduce((count, page) => count + 1 + countPages(page.children), 0) }

export default async function DocumentsPage() {
  const { session, spaces, pageGroups } = await getWorkspace()
  return <WorkspaceShell wide spaces={spaces} account={session?.user} pageGroups={pageGroups}>
    <div className="space-y-6"><div className="space-y-2"><h1 className="text-3xl font-semibold tracking-tight">Dokumentasi</h1><p className="text-muted-foreground">Pilih ruang untuk membaca panduan teknis, arsitektur sistem, dan SOP.</p></div>
      {!spaces.length && <div className="rounded-xl border border-dashed p-8 text-center"><h2 className="font-semibold">Belum ada dokumentasi</h2><p className="mt-2 text-sm text-muted-foreground">Dokumen yang dapat Anda akses akan muncul di sini.</p></div>}
      <div className="grid gap-4 md:grid-cols-2">{pageGroups.map(({space,tree}) => <Link key={space.id} href={spaceHref(space.slug)} className="group flex min-w-0 flex-col items-start gap-3 rounded-xl border bg-card p-5 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring"><div className="flex min-w-0 items-center gap-3"><HugeiconsIcon icon={File01Icon} aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" /><h2 className="break-words text-lg font-semibold group-hover:underline">{space.name}</h2></div>{space.description && <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{space.description}</p>}<div className="mt-auto flex w-full flex-wrap items-center justify-between gap-2 pt-2 text-sm"><span className="text-muted-foreground">{countPages(tree)} halaman</span><span className="font-medium">Buka ruang</span></div></Link>)}</div>
    </div>
  </WorkspaceShell>
}
