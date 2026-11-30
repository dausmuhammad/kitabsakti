import Link from "next/link"
import { HugeiconsIcon } from "@hugeicons/react"
import { SidebarLeftIcon } from "@hugeicons/core-free-icons"
import { BrandLogo } from "@/components/common/BrandLogo"
import { ThemeToggle } from "@/components/common/ThemeToggle"
import { Button } from "@/components/ui/button"
import { SearchCommandDialog } from "@/components/modals/SearchCommandDialog"
import { MobileNavigation, SpaceSwitcher } from "./LeftSidebar"
import { AccountMenu } from "./AccountMenu"

export function TopHeader({ spaces, space, tree, trail, currentSlug, account, publicGroups, sidebarOpen, onToggleSidebar }) {
  const role = account?.role
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b bg-background px-2 sm:px-4">
      <div className="flex min-w-0 items-center gap-1 sm:gap-2">
        <MobileNavigation spaces={spaces} space={space} tree={tree} trail={trail} currentSlug={currentSlug} role={role} publicGroups={publicGroups} />
        {(space || role === "admin" || publicGroups?.length > 0) && (
          <Button variant="ghost" size="icon" className="hidden lg:inline-flex" onClick={onToggleSidebar}
            aria-label={sidebarOpen ? "Sembunyikan pohon halaman" : "Tampilkan pohon halaman"}
            aria-expanded={sidebarOpen} aria-controls="desktop-page-tree">
            <HugeiconsIcon icon={SidebarLeftIcon} />
          </Button>
        )}
        <Link href="/" aria-label="Beranda kitabsakti" className="inline-flex shrink-0"><BrandLogo /></Link>
        {role && <div className="hidden min-w-0 lg:block"><SpaceSwitcher spaces={spaces} space={space} /></div>}
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <SearchCommandDialog />
        <ThemeToggle />
        {account ? <AccountMenu account={account} /> :
          <Button asChild variant="outline"><Link href="/login">Masuk</Link></Button>}
      </div>
    </header>
  )
}
