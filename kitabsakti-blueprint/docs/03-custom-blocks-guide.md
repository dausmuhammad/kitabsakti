# 03 — Panduan Custom Blocks BlockNote (kitabsakti)

Seluruh custom block wajib mematuhi dua prinsip utama:
1. **Gunakan komponen shadcn/ui + Radix UI** (`Popover`, `Button`, `Select`, `Input`, `Textarea`, `Checkbox`, `Tabs`, `Badge`) — dilarang memakai kontrol form mentah bawaan browser.
2. **Hormati `editor.isEditable`:** Saat `editor.isEditable === false` (mode baca atau portal publik), sembunyikan seluruh kontrol input/edit dan tampilkan tampilan dokumen yang bersih.

## Daftar Custom Blocks
1. **`callout` (`blueprints/blocks/CalloutBlock.jsx`):** Variants `info`, `warning`, `danger`, `tip`, `content: "inline"`.
2. **`apiEndpoint` (`blueprints/blocks/ApiEndpointBlock.jsx`):** Method, path, summary, requiresAuth, copy URL, Tabs Request/Response, `content: "none"`.
3. **`mermaid` (`blueprints/blocks/MermaidBlock.jsx`):** Mermaid syntax input, live SVG preview sinkron light/dark theme, error fallback aman, caption, `content: "none"`.
