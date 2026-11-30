import { useState } from "react";
import { createReactBlockSpec } from "@blocknote/react";
import { Copy, Check, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const METHOD_STYLES = {
  GET: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  POST: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
  PUT: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  PATCH: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30",
  DELETE: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
};

export const ApiEndpointBlock = createReactBlockSpec(
  {
    type: "apiEndpoint",
    propSchema: {
      method: { default: "GET", values: ["GET", "POST", "PUT", "PATCH", "DELETE"] },
      path: { default: "/api/v1/resource" },
      summary: { default: "Deskripsi singkat endpoint" },
      requiresAuth: { default: true },
      requestBody: { default: "{\n  \"example\": true\n}" },
      responseBody: { default: "{\n  \"status\": \"ok\"\n}" },
    },
    content: "none",
  },
  {
    render: ({ block, editor }) => {
      const isEditable = editor.isEditable;
      const [copiedPath, setCopiedPath] = useState(false);
      const updateProp = (key, value) => editor.updateBlock(block, { props: { ...block.props, [key]: value } });
      const methodBadgeClass = METHOD_STYLES[block.props.method] || METHOD_STYLES.GET;
      const authCheckboxId = `auth-${block.id}`;

      const handleCopyPath = async () => {
        try {
          await navigator.clipboard.writeText(block.props.path);
          setCopiedPath(true);
          setTimeout(() => setCopiedPath(false), 1500);
        } catch (_) {}
      };

      return (
        <div className="my-3 overflow-hidden rounded-lg border bg-card text-card-foreground">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              {isEditable ? (
                <Select value={block.props.method} onValueChange={(val) => updateProp("method", val)}>
                  <SelectTrigger className={`h-8 w-[105px] font-mono text-xs font-semibold ${methodBadgeClass}`}>
                    <SelectValue placeholder="Method" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(METHOD_STYLES).map((m) => (
                      <SelectItem key={m} value={m} className="font-mono text-xs">{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Badge variant="outline" className={`font-mono text-xs font-semibold ${methodBadgeClass}`}>{block.props.method}</Badge>
              )}
              {isEditable ? (
                <Input value={block.props.path} onChange={(e) => updateProp("path", e.target.value)} className="h-8 max-w-md bg-background font-mono text-xs" />
              ) : (
                <code className="truncate font-mono text-sm font-medium">{block.props.path}</code>
              )}
              {block.props.requiresAuth && (
                <Badge variant="secondary" className="gap-1 text-[11px]"><Lock className="h-3 w-3" />Auth</Badge>
              )}
            </div>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1.5 text-xs" onClick={handleCopyPath}>
              {copiedPath ? <><Check className="h-3.5 w-3.5 text-emerald-600" />Copied</> : <><Copy className="h-3.5 w-3.5" />Copy URL</>}
            </Button>
          </div>
          <div className="space-y-3 p-4">
            {isEditable ? (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Input value={block.props.summary} onChange={(e) => updateProp("summary", e.target.value)} className="h-8 bg-background text-sm" />
                <div className="flex shrink-0 items-center gap-2">
                  <Checkbox id={authCheckboxId} checked={Boolean(block.props.requiresAuth)} onCheckedChange={(c) => updateProp("requiresAuth", Boolean(c))} />
                  <Label htmlFor={authCheckboxId} className="cursor-pointer text-xs text-muted-foreground">Butuh Auth</Label>
                </div>
              </div>
            ) : (
              block.props.summary && <p className="text-sm text-muted-foreground">{block.props.summary}</p>
            )}
            <Tabs defaultValue="request" className="w-full">
              <TabsList className="h-8">
                <TabsTrigger value="request" className="text-xs">Request Body</TabsTrigger>
                <TabsTrigger value="response" className="text-xs">Response Example</TabsTrigger>
              </TabsList>
              <TabsContent value="request" className="mt-2">
                {isEditable ? (
                  <Textarea rows={5} value={block.props.requestBody} onChange={(e) => updateProp("requestBody", e.target.value)} className="bg-muted/50 font-mono text-xs" />
                ) : (
                  <pre className="overflow-x-auto rounded-md border bg-muted/50 p-3 font-mono text-xs"><code>{block.props.requestBody}</code></pre>
                )}
              </TabsContent>
              <TabsContent value="response" className="mt-2">
                {isEditable ? (
                  <Textarea rows={5} value={block.props.responseBody} onChange={(e) => updateProp("responseBody", e.target.value)} className="bg-muted/50 font-mono text-xs" />
                ) : (
                  <pre className="overflow-x-auto rounded-md border bg-muted/50 p-3 font-mono text-xs"><code>{block.props.responseBody}</code></pre>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      );
    },
  }
);
