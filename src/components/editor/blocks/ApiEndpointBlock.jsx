import { useId, useState } from "react"
import { createReactBlockSpec } from "@blocknote/react"
import { Badge } from "@/components/ui/badge"
import { HttpMethodBadge, httpMethodStyle } from "@/components/common/HttpMethodBadge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { documentationBlockConfigs, httpMethods } from "@/lib/documentation-blocks"
import { useDocumentationBlock } from "./DocumentationBlockContext"

const tabClass = "h-full min-h-10 min-w-0 whitespace-normal px-1 text-center text-xs leading-tight data-active:border-b-2 data-active:border-b-primary sm:px-2 sm:text-sm"

function ApiEndpoint({ block, editor }) {
  const { editable } = useDocumentationBlock(editor)
  const id = useId()
  const [copyState, setCopyState] = useState("")
  const { method, path, summary, requiresAuth, requestHeaders = "", requestBody, responseBody } = block.props

  function update(key, value) {
    editor.updateBlock(block, { props: { [key]: value } })
    if (key === "path") setCopyState("")
  }

  async function copyPath() {
    try {
      await navigator.clipboard.writeText(path)
      setCopyState("Path berhasil disalin.")
    } catch {
      setCopyState("Path belum berhasil disalin.")
    }
  }

  return (
    <section className="my-2 w-full min-w-0 overflow-hidden rounded-lg border bg-card text-card-foreground"
      aria-label="API Endpoint" contentEditable={false}>
      <div className="flex flex-wrap items-center gap-2 border-b bg-muted/40 px-3 py-3 sm:px-4">
        {editable ? (
          <>
            <Select value={method} onValueChange={value => update("method", value)}>
              <SelectTrigger aria-label="Metode HTTP" className={"font-mono " + httpMethodStyle(method)}><SelectValue /></SelectTrigger>
              <SelectContent><SelectGroup>
                {httpMethods.map(value => <SelectItem key={value} value={value}><HttpMethodBadge method={value} /></SelectItem>)}
              </SelectGroup></SelectContent>
            </Select>
            <Input aria-label="Path endpoint" value={path} className="min-w-0 flex-[1_1_10rem] font-mono"
              onChange={event => update("path", event.target.value)} />
          </>
        ) : (
          <>
            <HttpMethodBadge method={method} />
            <code className="min-w-0 flex-1 break-all text-sm">{path}</code>
          </>
        )}
        <Button variant="outline" size="sm" onClick={copyPath} disabled={!path}>{copyState || "Salin path"}</Button>
        <span className="sr-only" role="status">{copyState}</span>
      </div>
      <div className="flex flex-col gap-3 p-3 sm:p-4">
        {editable ? (
          <>
            <Input aria-label="Ringkasan endpoint" value={summary} placeholder="Ringkasan endpoint"
              onChange={event => update("summary", event.target.value)} />
            <Label htmlFor={id} className="flex min-h-9 w-fit cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5">
              <Checkbox id={id} className="shrink-0" checked={requiresAuth} onCheckedChange={value => update("requiresAuth", value === true)} />
              <span>Perlu autentikasi</span>
            </Label>
          </>
        ) : (
          <>
            {summary && <p className="text-sm text-muted-foreground">{summary}</p>}
            {requiresAuth && <Badge variant="outline">Perlu autentikasi</Badge>}
          </>
        )}
        <Tabs defaultValue="request" className="min-w-0">
          <TabsList className="grid h-auto! w-full grid-cols-3 items-stretch gap-0.5">
            <TabsTrigger value="headers" className={tabClass}>Header request</TabsTrigger>
            <TabsTrigger value="request" className={tabClass}>Request body</TabsTrigger>
            <TabsTrigger value="response" className={tabClass}>Contoh response</TabsTrigger>
          </TabsList>
          {[
            { value: "headers", label: "Header request", key: "requestHeaders", body: requestHeaders, placeholder: "Accept: application/json\nAuthorization: Bearer <token>" },
            { value: "request", label: "Request body", key: "requestBody", body: requestBody },
            { value: "response", label: "Contoh response", key: "responseBody", body: responseBody },
          ].map(item => (
            <TabsContent key={item.value} value={item.value}>
              {editable ? <Textarea aria-label={item.label} value={item.body} placeholder={item.placeholder} rows={5} className="font-mono"
                onChange={event => update(item.key, event.target.value)} /> :
                <pre className="overflow-auto rounded-md border bg-muted/40 p-3 text-xs"><code>{item.body || "—"}</code></pre>}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  )
}

export const createApiEndpoint = createReactBlockSpec(documentationBlockConfigs.apiEndpoint, { render: ApiEndpoint })
