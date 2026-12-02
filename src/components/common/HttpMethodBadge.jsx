import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const methodStyles = {
  GET: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  POST: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  PUT: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  PATCH: "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  DELETE: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  HEAD: "border-cyan-500/30 bg-cyan-500/10 text-cyan-800 dark:text-cyan-300",
  OPTIONS: "border-slate-500/30 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  TRACE: "border-pink-500/30 bg-pink-500/10 text-pink-700 dark:text-pink-300",
}

export function httpMethodStyle(method) {
  return Object.hasOwn(methodStyles, method) ? methodStyles[method] : "border-border bg-muted text-muted-foreground"
}

export function HttpMethodBadge({ method, className }) {
  return <Badge variant="outline" className={cn("font-mono", httpMethodStyle(method), className)}>{method}</Badge>
}
