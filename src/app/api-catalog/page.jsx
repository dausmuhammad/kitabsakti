import Link from "next/link"
import { database, getSession } from "@/lib/session"
import { listCatalog } from "@/lib/api-catalog-store"
import { WorkspaceShell } from "@/components/layout/WorkspaceShell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ServiceForm } from "@/components/catalog/CatalogForms"
import { CatalogNavigation } from "@/components/catalog/CatalogNavigation"
import { catalogTeamGroups } from "@/lib/catalog-teams"

export default async function CatalogPage({ searchParams }) {
  const session = await getSession()
  const services = await listCatalog(database(), session?.user)
  const groups = catalogTeamGroups(services)
  const { team } = await searchParams
  const selectedTeam = groups.find(group => (group.code || "unassigned") === team)
  const visibleGroups = (selectedTeam ? [selectedTeam] : groups).filter(group => group.services.length)
  return <WorkspaceShell wide spaces={[]} pageGroups={[]} account={session?.user} catalogNavigation={<CatalogNavigation services={services} currentTeam={selectedTeam ? team : "all"} />}>
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="space-y-2"><h1 className="text-3xl font-semibold tracking-tight">API Catalog</h1><p className="text-muted-foreground">Jelajahi layanan dan referensi endpoint berdasarkan tim.</p></div>{session?.user.role === "admin" && <ServiceForm />}</div>
      <nav aria-label="Filter tim" className="flex flex-wrap gap-2">
        <Button asChild variant={!selectedTeam ? "secondary" : "outline"} size="sm"><Link href="/api-catalog" aria-current={!selectedTeam ? "page" : undefined}>Semua tim <span className="text-muted-foreground">{services.length}</span></Link></Button>
        {groups.filter(group => group.code || group.services.length).map(group => { const key = group.code || "unassigned"; return <Button key={key} asChild size="sm" variant={team === key ? "secondary" : "outline"}><Link href={`/api-catalog?team=${key}`} aria-current={team === key ? "page" : undefined}>{group.code || group.name}<span className="text-muted-foreground">{group.services.length}</span></Link></Button> })}
      </nav>
      {(!services.length || (selectedTeam && !selectedTeam.services.length)) && <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center"><h2 className="font-semibold">Belum ada layanan API</h2><p className="mt-2 text-sm text-muted-foreground">{selectedTeam ? `Belum ada layanan yang dapat Anda akses untuk tim ${selectedTeam.code || selectedTeam.name}.` : "Belum ada layanan yang dapat Anda akses."}{session?.user.role === "admin" ? " Pilih Tambah layanan untuk memulai." : ""}</p></div>}
      {visibleGroups.map(group => <section key={group.code} className="space-y-3"><div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><h2 className="text-lg font-semibold">{group.code || group.name}</h2>{group.code && <p className="text-sm text-muted-foreground">{group.name}</p>}</div>
        <div className={group.services.length > 2 ? "grid gap-3 md:grid-cols-2 xl:grid-cols-3" : "grid gap-3"}>{group.services.map(service => <Link key={service.id} href={`/api-catalog/${service.id}`} className="group flex min-w-0 flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring">
          <div className="min-w-0 flex-1 space-y-2"><div className="flex flex-wrap items-center gap-2"><h3 className="break-words font-semibold group-hover:underline">{service.name}</h3><Badge variant="outline">{service.visibility === "public" ? "Publik" : "Internal"}</Badge></div>{service.description && <p className="line-clamp-2 break-words text-sm leading-relaxed text-muted-foreground">{service.description}</p>}<p className="text-sm text-muted-foreground">{service.endpoint_count} endpoint</p></div><span className="shrink-0 text-sm font-medium">Lihat endpoint</span>
        </Link>)}</div>
      </section>)}
    </div>
  </WorkspaceShell>
}
