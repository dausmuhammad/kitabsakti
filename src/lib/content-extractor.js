function textFrom(value) {
  if (typeof value === "string") return value
  if (Array.isArray(value)) return value.map(textFrom).join("")
  if (!value || typeof value !== "object") return ""
  return ["text", "content", "rows", "cells"].map(key => textFrom(value[key])).join(" ")
}

export function extractContentText(blocks) {
  return blocks.flatMap(block => [
    textFrom(block.content),
    ...["caption", "title", "method", "path", "summary", "code"].map(key => textFrom(block.props?.[key])),
    extractContentText(block.children ?? []),
  ]).filter(text => text.trim()).join(" ")
}
