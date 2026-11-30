"use client"

import { useState } from "react"
import { TopHeader } from "./TopHeader"
import { LeftSidebar } from "./LeftSidebar"

export function WorkspaceShell({ spaces, space, tree = [], trail = [], currentSlug, account, publicGroups, children, toc }) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const role = account?.role
  return (
    <div className="group/workspace" data-sidebar={sidebarOpen ? "open" : "closed"}>
      <TopHeader spaces={spaces} space={space} tree={tree} trail={trail} currentSlug={currentSlug} account={account} publicGroups={publicGroups}
        sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen(open => !open)} />
      <div className="flex min-h-[calc(100dvh-4rem)] items-start">
        <LeftSidebar tree={tree} space={space} trail={trail} currentSlug={currentSlug} role={role} publicGroups={publicGroups} />
        <main className="min-w-0 flex-1 px-5 py-9 sm:px-7 lg:py-12">
          <div className="mx-auto max-w-3xl">{children}</div>
        </main>
        {toc}
      </div>
    </div>
  )
}
