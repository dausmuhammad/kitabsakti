import Link from "next/link"
import { database, getSession } from "@/lib/session"
import { listCatalog } from "@/lib/api-catalog-store"
import { WorkspaceShell } from "@/components/layout/WorkspaceShell"
import { Badge } from "@/components/ui/badge"
import { ServiceForm } from "@/components/catalog/CatalogForms"
import { CatalogNavigation } from "@/components/catalog/CatalogNavigation"
import { catalogTeamGroups } from "@/lib/catalog-teams"

export default async function CatalogPage() {
  const session = await getSession()
  const services = await listCatalog(database(),session?.user)
  return <WorkspaceShell spaces={[]} pageGroups={[]} account={session?.user} catalogNavigation={<CatalogNavigation services={services} />}>
    <div className="space-y-6">
      <div className="space-y-3"><h1 className="text-3xl font-semibold tracking-tight">API Catalog</h1><p className="text-muted-foreground">Referensi endpoint manual dan OpenAPI, dikelompokkan per tim dan layanan.</p>{session?.user.role === "admin" && <ServiceForm />}</div>
      {!services.length && <p className="text-sm text-muted-foreground">Belum ada layanan API yang bisa dibuka.{session?.user.role === "admin" ? " Tambahkan layanan untuk memulai." : ""}</p>}
      {catalogTeamGroups(services).filter(team => team.code || team.services.length).map(team => <section key={team.code} id={team.code || "unassigned"} className="scroll-mt-32 space-y-3"><div><h2 className="text-xl font-semibold">{team.code || team.name}</h2>{team.code && <p className="text-sm text-muted-foreground">{team.name}</p>}</div>{!team.services.length && <p className="text-sm text-muted-foreground">Belum ada layanan API yang bisa dibuka untuk tim ini.</p>}<div className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{team.services.map(service => <Link key={service.id} href={"/api-catalog/"+service.id} className="flex min-w-0 flex-col gap-3 rounded-lg border p-4 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring">
        <Badge variant="outline" className="self-start">{service.visibility === "public" ? "Publik" : "Internal"}</Badge><h2 className="break-words font-semibold">{service.name}</h2><p className="line-clamp-3 break-words text-sm text-muted-foreground">{service.description || "Belum ada deskripsi layanan."}</p><p className="mt-auto text-xs text-muted-foreground">{service.endpoint_count} endpoint</p><span className="text-sm text-primary">Buka katalog →</span>
      </Link>)}</div></section>)}
    </div>
  </WorkspaceShell>
}


