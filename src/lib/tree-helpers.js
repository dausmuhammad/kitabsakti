export function spaceHref(slug) {
  return "/spaces/" + encodeURIComponent(slug)
}

export function pageHref(spaceSlug, slug) {
  return spaceHref(spaceSlug) + "/pages/" + encodeURIComponent(slug)
}

export function buildPageTree(pages) {
  const nodes = new Map(pages.map(page => [page.id, { ...page, children: [] }]))
  const roots = []
  for (const node of nodes.values()) {
    const parent = nodes.get(node.parent_id)
    if (parent) parent.children.push(node)
    else roots.push(node)
  }
  return roots
}

export function pageAncestors(pages, slug) {
  const nodes = new Map(pages.map(page => [page.id, page]))
  const ancestors = []
  let page = pages.find(item => item.slug === slug)
  while (page) {
    ancestors.push(page)
    page = nodes.get(page.parent_id)
  }
  return ancestors.reverse()
}
