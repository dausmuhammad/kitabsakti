function inlineText(content) {
  if (typeof content === "string") return content
  if (!Array.isArray(content)) return ""
  return content.map(part => part.text ?? inlineText(part.content)).join("")
}

export function extractToc(blocks) {
  const headings = []
  function visit(items) {
    for (const block of items) {
      const level = block.props?.level
      const text = inlineText(block.content).trim()
      if (block.type === "heading" && (level === 2 || level === 3) && text && block.id) {
        headings.push({ id: block.id, level, text })
      }
      visit(block.children ?? [])
    }
  }
  visit(blocks)
  return headings
}

export function headingTarget(id, root = document) {
  const selector = '[data-id="' + CSS.escape(id) + '"]'
  return root.querySelector('[data-node-type="blockContainer"]' + selector) ?? root.querySelector(selector)
}
