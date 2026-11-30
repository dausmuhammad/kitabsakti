import Link from "next/link"
import { notFound } from "next/navigation"
import { EditableDocument } from "@/components/editor/EditableDocument"
import { DocEditorWrapper } from "@/components/editor/DocEditorWrapper"
import { RightToc } from "@/components/layout/RightToc"
import { WorkspaceShell } from "@/components/layout/WorkspaceShell"
import { getDocument, getWorkspace } from "@/lib/documents"
import { extractToc } from "@/lib/toc-extractor"
import { buildPageTree, pageAncestors, pageHref, spaceHref } from "@/lib/tree-helpers"

const dateFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" })

export default async function DocumentPage({ params }) {
  const { spaceSlug, pageSlug } = await params
  const [workspace, page] = await Promise.all([getWorkspace(spaceSlug), getDocument(spaceSlug, pageSlug)])
  if (!page) notFound()
  const { session, spaces, space, pages, publicGroups } = workspace
  const ancestors = pageAncestors(pages, pageSlug)
  const blocks = Array.isArray(page.content_json) ? page.content_json : []
  const headings = extractToc(blocks)

  const metadata = <>Diperbarui oleh {page.updated_by} pada <time dateTime={page.updated_at.toISOString()}>{dateFormat.format(page.updated_at)}</time></>

  return (
    <WorkspaceShell spaces={spaces} space={space} tree={buildPageTree(pages)} currentSlug={pageSlug}
      trail={ancestors.map(parent => parent.slug)} account={session?.user} publicGroups={publicGroups} toc={<RightToc headings={headings} />}>
      <nav aria-label="Jalur halaman" className="mb-5">
        <ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <li><Link href={spaceHref(space.slug)} className="hover:text-foreground">{space.name}</Link></li>
          {ancestors.slice(0, -1).map(parent => (
            <li key={parent.id} className="flex items-center gap-2">
              <span aria-hidden="true">/</span>
              <Link href={pageHref(space.slug, parent.slug)} className="hover:text-foreground">{parent.title}</Link>
            </li>
          ))}
          <li className="flex items-center gap-2 text-foreground"><span aria-hidden="true">/</span><span aria-current="page">{page.title}</span></li>
        </ol>
      </nav>
      {session ? <EditableDocument key={page.id} page={{ id: page.id, title: page.title, status: page.status, content_json: blocks, version: page.version }}
        spaceId={space.id} isAdmin={session.user.role === "admin"} metadata={metadata} /> : <article>
        <div className="mb-2 flex flex-wrap items-center gap-3">
          <h1 className="break-words text-3xl font-semibold tracking-tight sm:text-4xl">{page.title}</h1>
        </div>
        <p className="mb-7 text-sm text-muted-foreground">
          {metadata}
        </p>
        {blocks.length ? <DocEditorWrapper key={page.id} blocks={blocks} headings={headings} /> :
          <p className="text-muted-foreground">Halaman ini belum berisi konten.</p>}
      </article>}
    </WorkspaceShell>
  )
}
