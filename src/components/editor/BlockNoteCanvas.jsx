"use client"

import { useEffect, useRef, useState } from "react"
import { BlockNoteSchema, filterSuggestionItems, insertOrUpdateBlockForSlashMenu } from "@blocknote/core"
import { getDefaultReactSlashMenuItems, SuggestionMenuController, useCreateBlockNote } from "@blocknote/react"
import { HugeiconsIcon } from "@hugeicons/react"
import { CodeIcon, InformationCircleIcon, WorkflowSquare03Icon } from "@hugeicons/core-free-icons"
import { createApiEndpoint } from "./blocks/ApiEndpointBlock"
import { createCallout } from "./blocks/CalloutBlock"
import { createMermaid } from "./blocks/MermaidBlock"
import { DocumentationBlockContext } from "./blocks/DocumentationBlockContext"
import { BlockNoteView } from "@blocknote/shadcn"
import "@blocknote/shadcn/style.css"
import { headingTarget } from "@/lib/toc-extractor"
import * as Button from "@/components/ui/button"
import * as Input from "@/components/ui/input"
import * as Label from "@/components/ui/label"

const components = { Button, Input, Label }
const schema = BlockNoteSchema.create().extend({
  blockSpecs: { callout: createCallout(), apiEndpoint: createApiEndpoint(), mermaid: createMermaid() },
})

const documentationItems = [
  { type: "callout", title: "Catatan", aliases: ["alert", "catatan", "peringatan"], icon: InformationCircleIcon },
  { type: "apiEndpoint", title: "Endpoint API", aliases: ["api", "endpoint", "http"], icon: CodeIcon },
  { type: "mermaid", title: "Diagram Mermaid", aliases: ["diagram", "flowchart"], icon: WorkflowSquare03Icon },
]

export default function BlockNoteCanvas({ blocks, headings, editable = false, onChange, uploadFile }) {
  const editor = useCreateBlockNote({ schema, initialContent: blocks?.length ? blocks : undefined, uploadFile }, [blocks, uploadFile])
  const canvas = useRef(null)
  const initializedHash = useRef("")
  const [theme, setTheme] = useState("light")

  useEffect(() => {
    const root = document.documentElement
    const update = () => setTheme(root.classList.contains("dark") ? "dark" : "light")
    const observer = new MutationObserver(update)
    observer.observe(root, { attributes: true, attributeFilter: ["class"] })
    update()
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const hash = location.hash
    if (!hash || initializedHash.current === hash || !canvas.current) return
    const heading = headings.find(item => "#" + encodeURIComponent(item.id) === hash)
    if (!heading) return
    const frame = requestAnimationFrame(() => {
      const target = canvas.current && headingTarget(heading.id, canvas.current)
      if (target) {
        initializedHash.current = hash
        target.scrollIntoView()
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [headings])

  return (
    <div ref={canvas} className="document-canvas">
      <DocumentationBlockContext.Provider value={{ editable, theme }}>
        <BlockNoteView editor={editor} editable={editable} slashMenu={false}
          onChange={onChange ? () => onChange(editor.document) : undefined} theme={theme} shadCNComponents={components}>
          {editable && (
            <SuggestionMenuController triggerCharacter="/" getItems={async query => filterSuggestionItems([
              ...getDefaultReactSlashMenuItems(editor),
              ...documentationItems.map(item => ({
                title: item.title,
                aliases: item.aliases,
                group: "Dokumentasi",
                icon: <HugeiconsIcon icon={item.icon} />,
                onItemClick: () => insertOrUpdateBlockForSlashMenu(editor, { type: item.type }),
              })),
            ], query)} />
          )}
        </BlockNoteView>
      </DocumentationBlockContext.Provider>
    </div>
  )
}
