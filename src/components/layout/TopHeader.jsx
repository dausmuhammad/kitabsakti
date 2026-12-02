import Link from "next/link"
import { usePathname } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { SidebarLeftIcon, File01Icon, CodeIcon } from "@hugeicons/core-free-icons"
import { BrandLogo } from "@/components/common/BrandLogo"
import { ThemeToggle } from "@/components/common/ThemeToggle"
import { Button } from "@/components/ui/button"
import { SearchCommandDialog } from "@/components/modals/SearchCommandDialog"
import { MobileNavigation, SpaceSwitcher } from "./LeftSidebar"
import { AccountMenu } from "./AccountMenu"

export function TopHeader({ spaces, space, tree, trail, currentSlug, account, pageGroups, sidebarOpen, onToggleSidebar, catalogNavigation, home = false }) {
  const role = account?.role
  const pathname = usePathname()
  const catalog = pathname.startsWith("/api-catalog")
  return (
    <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center justify-between gap-2 border-b bg-background px-2 py-2 sm:px-4">
      <div className="flex min-w-0 items-center gap-1 sm:gap-2">
        {!home && <MobileNavigation spaces={spaces} space={space} tree={tree} trail={trail} currentSlug={currentSlug} role={role} pageGroups={pageGroups} catalogNavigation={catalogNavigation} />}
        {!home && <Button variant="ghost" size="icon" className="hidden lg:inline-flex" onClick={onToggleSidebar}
          aria-label={sidebarOpen ? "Sembunyikan pohon halaman" : "Tampilkan pohon halaman"}
          aria-expanded={sidebarOpen} aria-controls="desktop-page-tree">
          <HugeiconsIcon icon={SidebarLeftIcon} />
        </Button>}
        <Link href="/" aria-label="Beranda kitabsakti" className="inline-flex shrink-0"><BrandLogo /></Link>
        {!home && !catalog && <div className="hidden min-w-0 xl:block"><SpaceSwitcher spaces={spaces} space={space} /></div>}
      </div>
      <nav aria-label="Menu utama" className="order-last flex w-full gap-1 sm:order-none sm:w-auto sm:mr-auto sm:ml-4">
        {[{href:"/documents",label:"Dokumentasi",icon:File01Icon,active:!home && !catalog},{href:"/api-catalog",label:"API Catalog",icon:CodeIcon,active:catalog}].map(item => <Button key={item.href} asChild variant={item.active ? "secondary" : "ghost"} className="flex-1 sm:flex-none"><Link href={item.href} aria-current={item.active ? "page" : undefined}><HugeiconsIcon icon={item.icon} aria-hidden="true" />{item.label}</Link></Button>)}
      </nav>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <SearchCommandDialog />
        <ThemeToggle />
        {account ? <AccountMenu account={account} /> :
          <Button asChild variant="outline"><Link href="/login">Masuk</Link></Button>}
      </div>
    </header>
  )
}
