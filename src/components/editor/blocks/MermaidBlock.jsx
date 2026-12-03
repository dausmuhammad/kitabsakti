import { useEffect, useId, useState } from "react"
import { createReactBlockSpec } from "@blocknote/react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { documentationBlockConfigs } from "@/lib/documentation-blocks"
import { useDocumentationBlock } from "./DocumentationBlockContext"

let renderQueue = Promise.resolve()

function renderDiagram(id, code, theme, isCurrent) {
  const task = renderQueue.then(async () => {
    if (!isCurrent()) return
    const { default: mermaid } = await import("mermaid")
    if (!isCurrent()) return
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      suppressErrorRendering: true,
      maxTextSize: 25000,
      maxEdges: 350,
      theme: theme === "dark" ? "dark" : "default",
      htmlLabels: false,
      secure: ["secure", "securityLevel", "startOnLoad", "maxTextSize", "suppressErrorRendering", "maxEdges", "theme", "htmlLabels"],
    })
    return (await mermaid.render(id, code)).svg
  })
  renderQueue = task.catch(() => {})
  return task
}

function MermaidDiagram({ block, editor }) {
  const { editable, theme } = useDocumentationBlock(editor)
  const id = "mermaid-" + useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const { code, caption } = block.props
  const [preview, setPreview] = useState(null)

  useEffect(() => {
    if (!code.trim()) return
    let active = true
    let url
    const timer = setTimeout(async () => {
      try {
        const svg = await renderDiagram(id, code, theme, () => active)
        if (!active || !svg) return
        url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }))
        setPreview({ code, theme, url })
      } catch {
        if (active) setPreview({ code, theme, error: true })
      }
    }, editable ? 220 : 0)
    return () => {
      active = false
      clearTimeout(timer)
      if (url) URL.revokeObjectURL(url)
    }
  }, [id, code, theme, editable])

  const current = preview?.code === code && preview.theme === theme ? preview : null

  return (
    <figure className="my-2 flex flex-col gap-3 rounded-lg border bg-card p-3 text-card-foreground sm:p-4" contentEditable={false}>
      {editable && <Textarea aria-label="Sintaks Mermaid" value={code} rows={5} maxLength={25000} className="font-mono"
        onChange={event => editor.updateBlock(block, { props: { code: event.target.value } })} />}
      <div className="flex min-h-16 items-center justify-center overflow-auto rounded-md bg-muted/30 p-3">
        {current?.url ?
          // eslint-disable-next-line @next/next/no-img-element -- Mermaid provides a temporary SVG blob URL.
          <img src={current.url} alt={caption || "Diagram Mermaid"} /> :
          <p role="status" className="text-sm text-muted-foreground">
            {!code.trim() ? "Belum ada diagram untuk ditampilkan." :
              current?.error ? "Diagram belum dapat ditampilkan. Periksa kembali sintaks Mermaid." : "Memuat diagram…"}
          </p>}
      </div>
      {editable ? <Input aria-label="Keterangan diagram" value={caption} placeholder="Keterangan diagram"
        onChange={event => editor.updateBlock(block, { props: { caption: event.target.value } })} /> :
        caption && <figcaption className="text-center text-sm text-muted-foreground">{caption}</figcaption>}
    </figure>
  )
}

export const createMermaid = createReactBlockSpec(documentationBlockConfigs.mermaid, { render: MermaidDiagram })
