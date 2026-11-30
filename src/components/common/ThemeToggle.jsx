"use client"

import { useSyncExternalStore } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Moon02Icon, Sun01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { themeKey } from "@/lib/theme"

function readTheme() {
  return document.documentElement.classList.contains("dark")
}

function subscribe(listener) {
  const root = document.documentElement
  const media = window.matchMedia("(prefers-color-scheme: dark)")
  function systemChanged(event) {
    let preference
    try { preference = localStorage.getItem(themeKey) } catch {}
    if (preference !== "dark" && preference !== "light") root.classList.toggle("dark", event.matches)
  }
  const observer = new MutationObserver(listener)
  observer.observe(root, { attributeFilter: ["class"] })
  media.addEventListener("change", systemChanged)
  return () => {
    observer.disconnect()
    media.removeEventListener("change", systemChanged)
  }
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, readTheme, () => false)
  const label = dark ? "Aktifkan tema terang" : "Aktifkan tema gelap"
  function toggle() {
    const next = !readTheme()
    try { localStorage.setItem(themeKey, next ? "dark" : "light") } catch {}
    document.documentElement.classList.toggle("dark", next)
  }

  return (
    <Button variant="outline" size="icon" onClick={toggle} aria-label={label} title={label}>
      <HugeiconsIcon icon={Moon02Icon} aria-hidden="true" className="dark:hidden" />
      <HugeiconsIcon icon={Sun01Icon} aria-hidden="true" className="hidden dark:block" />
    </Button>
  )
}
