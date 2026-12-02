import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { File01Icon, CodeIcon } from "@hugeicons/core-free-icons"
import { WorkspaceShell } from "@/components/layout/WorkspaceShell"
import { Button } from "@/components/ui/button"
import { getWorkspace } from "@/lib/documents"
import { spaceHref } from "@/lib/tree-helpers"

export default async function Home() {
  const {session,spaces,pageGroups} = await getWorkspace()
  return <WorkspaceShell home spaces={spaces} account={session?.user} pageGroups={pageGroups}>
    <div className="space-y-6">
      <div className="space-y-2"><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Pusat pengetahuan tim</h1><p className="text-muted-foreground">Dokumentasi API, arsitektur sistem, dan SOP dalam satu tempat.</p></div>
      <div className="grid gap-3 md:grid-cols-2">
        {[{title:"Dokumentasi",icon:File01Icon,href:"/documents",description:"Panduan, arsitektur sistem, dan SOP dalam ruang dokumentasi.",action:"Buka Dokumentasi"},{title:"API Catalog",icon:CodeIcon,href:"/api-catalog",description:"Layanan API per tim, schema, serta contoh request dan response.",action:"Buka API Catalog"}].map(item => <section key={item.href} className="flex flex-col items-start gap-3 rounded-lg border bg-card p-5"><div className="flex items-center gap-3"><div className="rounded-md bg-primary/10 p-2 text-primary"><HugeiconsIcon icon={item.icon} size={22} aria-hidden="true" /></div><h2 className="text-lg font-semibold">{item.title}</h2></div><p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p><Button asChild variant={item.href === "/documents" ? "default" : "outline"} className="mt-auto"><Link href={item.href}>{item.action}</Link></Button></section>)}
      </div>
      {!!spaces.length && <section className="space-y-3 border-t pt-4"><h2 className="font-semibold">Ruang dokumentasi</h2><div className="flex flex-wrap gap-2">{spaces.map(space => <Button key={space.id} asChild variant="outline" className="h-auto min-h-9 justify-start whitespace-normal text-left"><Link href={spaceHref(space.slug)}>{space.name}</Link></Button>)}</div></section>}
      <footer className="flex flex-wrap justify-between gap-2 border-t pt-4 text-sm text-muted-foreground"><span className="font-medium">kitabsakti</span><span>Basis pengetahuan internal & publik</span></footer>
    </div>
  </WorkspaceShell>
}
