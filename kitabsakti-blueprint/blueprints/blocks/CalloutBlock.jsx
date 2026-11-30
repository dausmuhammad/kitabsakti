import { createReactBlockSpec } from "@blocknote/react";
import { AlertTriangle, Info, ShieldAlert, Lightbulb } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const VARIANTS = {
  info: { label: "Info", icon: Info, boxClass: "border-blue-500/30 bg-blue-500/10", iconClass: "text-blue-600 dark:text-blue-400" },
  warning: { label: "Warning", icon: AlertTriangle, boxClass: "border-amber-500/30 bg-amber-500/10", iconClass: "text-amber-600 dark:text-amber-400" },
  danger: { label: "Danger", icon: ShieldAlert, boxClass: "border-red-500/30 bg-red-500/10", iconClass: "text-red-600 dark:text-red-400" },
  tip: { label: "Tip", icon: Lightbulb, boxClass: "border-emerald-500/30 bg-emerald-500/10", iconClass: "text-emerald-600 dark:text-emerald-400" },
};

export const CalloutBlock = createReactBlockSpec(
  {
    type: "callout",
    propSchema: {
      variant: { default: "info", values: ["info", "warning", "danger", "tip"] },
      title: { default: "Catatan" },
    },
    content: "inline",
  },
  {
    render: ({ block, editor, contentRef }) => {
      const current = VARIANTS[block.props.variant] || VARIANTS.info;
      const IconComponent = current.icon;
      const isEditable = editor.isEditable;

      return (
        <div className={`my-2 rounded-lg border border-l-4 p-4 transition-colors ${current.boxClass}`}>
          <div className="flex items-start gap-3">
            {isEditable ? (
              <Popover>
                <PopoverTrigger asChild>
                  <Button type="button" variant="ghost" size="icon" className={`h-7 w-7 shrink-0 ${current.iconClass}`}>
                    <IconComponent className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-40 p-1" align="start">
                  {Object.entries(VARIANTS).map(([key, cfg]) => {
                    const ItemIcon = cfg.icon;
                    return (
                      <Button key={key} type="button" variant="ghost" size="sm" className="w-full justify-start gap-2"
                        onClick={() => editor.updateBlock(block, { props: { ...block.props, variant: key } })}>
                        <ItemIcon className={`h-4 w-4 ${cfg.iconClass}`} />
                        <span>{cfg.label}</span>
                      </Button>
                    );
                  })}
                </PopoverContent>
              </Popover>
            ) : (
              <div className={`mt-0.5 p-1 ${current.iconClass}`}><IconComponent className="h-4 w-4" /></div>
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              {isEditable ? (
                <Input value={block.props.title}
                  onChange={(e) => editor.updateBlock(block, { props: { ...block.props, title: e.target.value } })}
                  placeholder="Judul callout..."
                  className="h-7 border-transparent bg-transparent px-1 text-sm font-semibold shadow-none focus-visible:border-input" />
              ) : (
                block.props.title && <div className="text-sm font-semibold text-foreground">{block.props.title}</div>
              )}
              <div ref={contentRef} className="min-h-[1.5rem] text-sm text-foreground/90 outline-none" />
            </div>
          </div>
        </div>
      );
    },
  }
);
