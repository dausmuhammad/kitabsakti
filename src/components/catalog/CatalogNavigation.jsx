import Link from "next/link"
import { Button } from "@/components/ui/button"
import { HttpMethodBadge } from "@/components/common/HttpMethodBadge"
import { catalogTeamGroups } from "@/lib/catalog-teams"

export function CatalogNavigation({ services, service, endpoints = [], selectedId }) {
  const groups = new Map()
  for (const endpoint of endpoints) {
    const tag = endpoint.tags[0] ?? "General"
    if (!groups.has(tag)) groups.set(tag, [])
    groups.get(tag).push(endpoint)
  }
  return <nav aria-label="Navigasi API Catalog" className="space-y-4">
    <Button asChild variant="ghost" className="w-full justify-start"><Link href="/api-catalog">← Semua layanan</Link></Button>
    {service ? <>
      <h2 className="break-words px-2 text-sm font-medium">{service.name}</h2>
      {[...groups].map(([tag,items]) => <section key={tag}><h3 className="mb-2 break-words px-2 text-xs text-muted-foreground">{tag}</h3><ul className="space-y-1">{items.map(endpoint => <li key={endpoint.id}><Button asChild variant={endpoint.id === selectedId ? "secondary" : "ghost"} className="h-auto min-h-9 w-full items-start justify-start gap-2 whitespace-normal px-2 py-2 text-left"><Link href={`/api-catalog/${service.id}?endpoint=${endpoint.id}`} aria-current={endpoint.id === selectedId ? "page" : undefined}><HttpMethodBadge method={endpoint.method} className="text-[10px]" /><span className="min-w-0 break-all text-xs leading-relaxed">{endpoint.path}<span className="block text-muted-foreground">{endpoint.source === "manual" ? "Manual" : "OpenAPI"}{endpoint.missing ? " · Tidak ada di sumber" : ""}</span></span></Link></Button></li>)}</ul></section>)}
    </> : catalogTeamGroups(services).filter(team => team.code || team.services.length).map(team => <section key={team.code} className="space-y-1"><Button asChild variant="ghost" className="w-full justify-start"><Link href={`/api-catalog#${team.code || "unassigned"}`}>{team.code || team.name}</Link></Button><ul className="space-y-1 pl-3">{team.services.map(item => <li key={item.id}><Button asChild variant="ghost" className="h-auto min-h-9 w-full justify-start whitespace-normal text-left"><Link href={"/api-catalog/"+item.id}>{item.name}</Link></Button></li>)}</ul></section>)}
  </nav>
}
