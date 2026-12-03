"use client"

import { useState } from "react"
import { TopHeader } from "./TopHeader"
import { LeftSidebar } from "./LeftSidebar"

export function WorkspaceShell({ spaces, space, tree = [], trail = [], currentSlug, account, pageGroups, children, toc, catalogNavigation, home = false, wide = false }) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const role = account?.role
  return (
    <div className="group/workspace [--workspace-header:6.5rem] lg:[--workspace-header:4rem]" data-sidebar={sidebarOpen ? "open" : "closed"}>
      <TopHeader spaces={spaces} space={space} tree={tree} trail={trail} currentSlug={currentSlug} account={account} pageGroups={pageGroups}
        catalogNavigation={catalogNavigation} home={home}
        sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen(open => !open)} />
      <div className="flex min-h-[calc(100dvh-var(--workspace-header))] items-start">
        {!home && <LeftSidebar tree={tree} space={space} trail={trail} currentSlug={currentSlug} role={role} pageGroups={pageGroups} catalogNavigation={catalogNavigation} />}
        <main className={home ? "min-w-0 flex-1 px-5 py-6 sm:px-7 lg:py-8" : "min-w-0 flex-1 px-5 py-9 sm:px-7 lg:py-12"}>
          <div className={home || wide ? "mx-auto max-w-6xl" : "mx-auto max-w-3xl"}>{children}</div>
        </main>
        {toc}
      </div>
    </div>
  )
}
