import { useEffect, useId, useState } from "react";
import { createReactBlockSpec } from "@blocknote/react";
import mermaid from "mermaid";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const MermaidBlock = createReactBlockSpec(
  {
    type: "mermaid",
    propSchema: {
      code: { default: "flowchart TD\n  A[Start] --> B[Validasi]\n  B --> C[Selesai]" },
      caption: { default: "" },
    },
    content: "none",
  },
  {
    render: ({ block, editor }) => {
      const isEditable = editor.isEditable;
      const rawId = useId().replace(/:/g, "");
      const [svg, setSvg] = useState("");
      const [errorMsg, setErrorMsg] = useState("");
      const updateProp = (key, value) => editor.updateBlock(block, { props: { ...block.props, [key]: value } });

      useEffect(() => {
        let active = true;
        const renderDiagram = async () => {
          const isDark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
          mermaid.initialize({ startOnLoad: false, theme: isDark ? "dark" : "default", securityLevel: "loose" });
          try {
            const { svg: renderedSvg } = await mermaid.render(`mermaid-${block.id}-${rawId}`, block.props.code || "");
            if (active) { setSvg(renderedSvg); setErrorMsg(""); }
          } catch (err) {
            if (active) setErrorMsg(err?.message || "Sintaks Mermaid belum valid");
          }
        };
        renderDiagram();
        return () => { active = false; };
      }, [block.id, block.props.code, rawId]);

      return (
        <div className="my-3 rounded-lg border bg-card p-4 text-card-foreground">
          {isEditable ? (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">Mermaid Syntax</div>
                <Textarea rows={8} value={block.props.code} onChange={(e) => updateProp("code", e.target.value)} className="bg-muted/50 font-mono text-xs" />
              </div>
              <div className="flex flex-col justify-between rounded-md border bg-background p-3">
                <div className="mb-2 text-xs font-medium text-muted-foreground">Preview</div>
                {errorMsg ? (
                  <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 font-mono text-xs text-amber-700 dark:text-amber-400">{errorMsg}</div>
                ) : (
                  <div className="flex flex-1 items-center justify-center overflow-x-auto" dangerouslySetInnerHTML={{ __html: svg }} />
                )}
              </div>
            </div>
          ) : (
            <div className="flex justify-center overflow-x-auto py-2">
              {errorMsg ? <div className="text-xs text-muted-foreground">Diagram tidak dapat ditampilkan.</div> : <div dangerouslySetInnerHTML={{ __html: svg }} />}
            </div>
          )}
          {isEditable ? (
            <Input value={block.props.caption} onChange={(e) => updateProp("caption", e.target.value)} placeholder="Keterangan diagram (opsional)..."
              className="mt-3 h-8 border-transparent bg-transparent text-center text-xs text-muted-foreground shadow-none focus-visible:border-input" />
          ) : (
            block.props.caption && <p className="mt-2 text-center text-xs text-muted-foreground">{block.props.caption}</p>
          )}
        </div>
      );
    },
  }
);
