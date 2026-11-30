import { useState } from "react"
import { createReactBlockSpec } from "@blocknote/react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Alert02Icon, AlertCircleIcon, Idea01Icon, InformationCircleIcon } from "@hugeicons/core-free-icons"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { documentationBlockConfigs } from "@/lib/documentation-blocks"
import { useDocumentationBlock } from "./DocumentationBlockContext"

const variants = {
  info: { label: "Info", icon: InformationCircleIcon },
  warning: { label: "Peringatan", icon: Alert02Icon },
  danger: { label: "Bahaya", icon: AlertCircleIcon },
  tip: { label: "Tip", icon: Idea01Icon },
}

function Callout({ block, editor, contentRef }) {
  const { editable } = useDocumentationBlock(editor)
  const { variant, title } = block.props
  const current = variants[variant]
  const [variantOpen, setVariantOpen] = useState(false)

  return (
    <Alert variant={variant === "danger" ? "destructive" : "default"} className="my-2 bg-muted/35">
      <HugeiconsIcon icon={current.icon} aria-label={current.label} />
      <AlertTitle>
        {editable ? (
          <div className="flex flex-wrap items-center gap-2" contentEditable={false}>
            <Popover open={variantOpen} onOpenChange={setVariantOpen}>
              <PopoverTrigger asChild>
                <Button size="sm" variant="outline" aria-label="Varian Callout">{current.label}</Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="flex w-40 flex-col gap-1 p-2">
                {Object.entries(variants).map(([key, item]) => (
                  <Button key={key} size="sm" variant={key === variant ? "secondary" : "ghost"}
                    className="justify-start" aria-pressed={key === variant}
                    onClick={() => {
                      editor.updateBlock(block, { props: { variant: key } })
                      setVariantOpen(false)
                    }}>
                    <HugeiconsIcon icon={item.icon} data-icon="inline-start" />
                    {item.label}
                  </Button>
                ))}
              </PopoverContent>
            </Popover>
            <Input aria-label="Judul Callout" value={title} placeholder={current.label}
              className="min-w-32 flex-1" onChange={event => editor.updateBlock(block, { props: { title: event.target.value } })} />
          </div>
        ) : title || current.label}
      </AlertTitle>
      <AlertDescription>
        <div ref={contentRef} className="min-h-5" onMouseDown={event => {
          if (!editable || block.content.length) return
          event.preventDefault()
          editor.setTextCursorPosition(block, "start")
          editor.focus()
        }} />
      </AlertDescription>
    </Alert>
  )
}

export const createCallout = createReactBlockSpec(documentationBlockConfigs.callout, { render: Callout })
