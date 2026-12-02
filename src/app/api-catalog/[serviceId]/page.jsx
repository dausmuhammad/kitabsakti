import Link from "next/link"
import { notFound } from "next/navigation"
import { database, getSession } from "@/lib/session"
import { catalogDetail } from "@/lib/api-catalog-store"
import { WorkspaceShell } from "@/components/layout/WorkspaceShell"
import { CatalogDetail } from "@/components/catalog/CatalogDetail"
import { CatalogNavigation } from "@/components/catalog/CatalogNavigation"

export default async function ServicePage({ params,searchParams }) {
  const { serviceId } = await params
  const { endpoint, saved } = await searchParams
  const session = await getSession()
  let data
  try { data = await catalogDetail(database(),serviceId,session?.user) }
  catch(error) { if(error.status === 404) notFound(); throw error }
  const selectedId = data.endpoints.find(item => item.id === endpoint)?.id ?? data.endpoints[0]?.id
  return <WorkspaceShell spaces={[]} pageGroups={[]} account={session?.user}
    catalogNavigation={<CatalogNavigation service={data.service} endpoints={data.endpoints} selectedId={selectedId} />}>
    <nav aria-label="Jalur katalog" className="mb-6 text-sm text-muted-foreground"><Link href="/api-catalog" className="hover:underline">API Catalog</Link> / {data.service.name}</nav>
    {saved === "service" && <p role="status" className="mb-4 rounded-lg border bg-muted/40 p-3 text-sm">Pengaturan layanan tersimpan. Tim pemilik: {data.service.team_code ?? "Belum ditentukan"}.</p>}
    <CatalogDetail key={data.service.revision+":"+selectedId} {...data} selectedId={selectedId} role={session?.user.role} />
  </WorkspaceShell>
}

