"use client"

import { useEffect, useState } from "react"
import { cn } from "cn"
import { headingTarget } from "@/lib/toc-extractor"

export function RightToc({ headings }) {
  const [activeId, setActiveId] = useState(headings[0]?.id)

  useEffect(() => {
    if (!headings.length) return
    function update() {
      let current = headings[0].id
      for (const { id } of headings) {
        const node = headingTarget(id)
        if (!node || node.getBoundingClientRect().top > 110) break
        current = id
      }
      setActiveId(current)
    }
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    update()
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [headings])

  if (!headings.length) return null
  return (
    <aside className="sticky top-16 hidden max-h-[calc(100dvh-4rem)] w-56 shrink-0 overflow-y-auto border-s px-5 py-12 xl:block">
      <nav aria-label="Daftar isi">
        <h2 className="mb-3 text-sm font-medium">Di halaman ini</h2>
        <ul className="border-s text-sm">
          {headings.map(heading => (
            <li key={heading.id}>
              <a href={"#" + encodeURIComponent(heading.id)}
                onClick={event => {
                  const target = headingTarget(heading.id)
                  if (!target) return
                  event.preventDefault()
                  window.history.pushState(null, "", event.currentTarget.hash)
                  target.scrollIntoView()
                  setActiveId(heading.id)
                }}
                aria-current={activeId === heading.id ? "location" : undefined}
                className={cn("block border-s-2 border-transparent py-1.5 text-muted-foreground hover:text-foreground",
                  heading.level === 3 ? "ps-5" : "ps-3",
                  activeId === heading.id && "border-primary font-medium text-foreground")}>
                {heading.text}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
