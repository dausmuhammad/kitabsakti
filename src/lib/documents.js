import "server-only"
import { cache } from "react"
import { database, getSession } from "./session"
import { canEditDocs } from "./auth-guard"
import { buildPageTree, pageHref } from "./tree-helpers"

export const visiblePages = `WITH RECURSIVE visible_pages AS (
  SELECT id, space_id, parent_id, slug, title, status, order_index
  FROM pages
  WHERE parent_id IS NULL AND ($1::boolean OR status = 'published')
  UNION ALL
  SELECT p.id, p.space_id, p.parent_id, p.slug, p.title, p.status, p.order_index
  FROM pages p JOIN visible_pages parent ON p.parent_id = parent.id AND p.space_id = parent.space_id
  WHERE $1::boolean OR p.status = 'published'
)`

async function listSpaces(canEdit) {
  const { rows } = await database().query(
    visiblePages + `
    SELECT s.id, s.name, s.slug, s.icon, s.description
    FROM spaces s
    WHERE $1::boolean OR EXISTS (SELECT 1 FROM visible_pages p WHERE p.space_id = s.id)
    ORDER BY s.order_index, s.name, s.id`,
    [canEdit],
  )
  return rows
}

export const getWorkspace = cache(async function getWorkspace(spaceSlug) {
  const session = await getSession()
  const canEdit = canEditDocs(session)
  const spaces = await listSpaces(canEdit)
  const space = spaces.find(item => item.slug === spaceSlug)
  if (canEdit && !space) return { session, spaces, space, pages: [] }

  const { rows: pages } = await database().query(
    visiblePages + `
    SELECT id, space_id, parent_id, title, slug, status FROM visible_pages
    WHERE NOT $1::boolean OR space_id = $2
    ORDER BY order_index, title, id`,
    [canEdit, space?.id ?? null],
  )
  if (canEdit) return { session, spaces, space, pages }

  const bySpace = new Map(spaces.map(item => [item.id, []]))
  for (const page of pages) bySpace.get(page.space_id)?.push(page)
  const publicGroups = spaces.map(item => ({ space: item, tree: buildPageTree(bySpace.get(item.id)) }))
  return { session, spaces, space, pages: bySpace.get(space?.id) ?? [], publicGroups }
})

export async function getDocument(spaceSlug, pageSlug) {
  const { session, space } = await getWorkspace(spaceSlug)
  if (!space) return null

  const { rows: [page] } = await database().query(
    visiblePages + `
    SELECT p.id, p.title, p.slug, p.status, p.content_json, p.updated_at, p.xmin::text AS version, u.name AS updated_by
    FROM visible_pages v JOIN pages p ON p.id = v.id
    JOIN users u ON u.id = p.updated_by
    WHERE v.space_id = $2 AND v.slug = $3`,
    [canEditDocs(session), space.id, pageSlug],
  )
  return page ?? null
}

export async function searchPages(query) {
  const session = await getSession()
  const { rows } = await database().query(
    visiblePages + `
    SELECT p.title, p.slug, s.slug AS space_slug, s.name AS space_name
    FROM visible_pages p JOIN pages d ON d.id = p.id JOIN spaces s ON s.id = p.space_id
    WHERE strpos(lower(p.title), lower($2)) > 0 OR strpos(lower(d.content_text), lower($2)) > 0
    ORDER BY (lower(p.title) = lower($2)) DESC, (strpos(lower(p.title), lower($2)) > 0) DESC,
             s.order_index, p.order_index, p.title, p.id
    LIMIT 25`,
    [canEditDocs(session), query],
  )
  return rows.map(page => ({
    title: page.title,
    space: page.space_name,
    href: pageHref(page.space_slug, page.slug),
  }))
}
