import type { ContentBlock } from '$lib/blocks'
import type { ContentData, Frontmatter, GallerySection } from '$types/Content'
import fs from 'node:fs/promises'
import { BLOCK_COMPONENTS, isBlockComponent, isKitBlock } from '$lib/blocks'
import { pagePath } from '$lib/site'
import { error } from '@sveltejs/kit'
import matter from 'gray-matter'
import { marked } from 'marked'
import markedKatex from 'marked-katex-extension'
import { draftSlugs, isDraft, resolveContentFile } from './content'
import { findDirectives } from './directives'

// marked.use registers on the global instance, so this runs once per module
// and not once per page.
marked.use(markedKatex())

/**
 * Unwrap links that point at a page this build left out.
 *
 * A published page can reference a draft while the draft is being written. The
 * anchor becomes plain text rather than a link to a URL that will 404, which
 * also keeps the strict prerender from failing on a dead internal link. The
 * words stay, so the sentence still reads.
 */
function softenDraftLinks(html: string, drafts: Set<string>): string {
  if (drafts.size === 0)
    return html

  return [...drafts].reduce((acc, slug) => {
    const href = pagePath(slug)
    // Match the path with or without its trailing slash
    const pattern = new RegExp(
      `<a[^>]*href="${href.replace(/\/$/, '')}/?"[^>]*>([\\s\\S]*?)</a>`,
      'g',
    )

    return acc.replace(pattern, '$1')
  }, html)
}

/**
 * Split a markdown body into blocks: runs of rendered markdown and the
 * components written into it as directives, in document order.
 *
 * Each run is rendered on its own, so a directive always sits between
 * paragraphs rather than inside one. A directive naming a component that is
 * not registered is dropped with a warning, which is what you want at build
 * time: the page still ships, minus the typo. Names carrying the page's kit
 * prefix are let through for the kit to resolve.
 */
async function buildBlocks(source: string, drafts: Set<string>, kit?: string): Promise<ContentBlock[]> {
  const blocks: ContentBlock[] = []
  let cursor = 0
  let counter = 0

  const render = async (markdown: string) =>
    softenDraftLinks(await marked.parse(markdown), drafts)

  const pushHtml = async (markdown: string) => {
    if (!markdown.trim())
      return

    blocks.push({ kind: 'html', html: await render(markdown) })
  }

  for (const directive of findDirectives(source)) {
    await pushHtml(source.slice(cursor, directive.start))
    cursor = directive.end

    const shared = isBlockComponent(directive.name)
    if (!shared && !isKitBlock(kit, directive.name)) {
      console.warn(`Unknown content component ::${directive.name}, dropped`)
      continue
    }

    // A kit component always gets its body. Shared ones say whether they want it.
    const wantsBody = shared ? BLOCK_COMPONENTS[directive.name].body === 'markdown' : true

    const props = { ...directive.props }
    if (wantsBody && directive.body)
      props.html = await render(directive.body)

    blocks.push({ kind: 'component', name: directive.name, props, id: `block-${counter++}` })
  }

  await pushHtml(source.slice(cursor))

  return blocks
}

/**
 * Gallery sections as written in frontmatter. `name` is optional, and leaving
 * it off renders the group without a heading. Sections with no usable items are
 * dropped so a half-written block does not render an empty grid.
 */
function parseGallery(gallery: Frontmatter['gallery']): GallerySection[] {
  if (!Array.isArray(gallery))
    return []

  return gallery
    .filter(section => section && Array.isArray(section.items))
    .map(section => ({
      name: section.name,
      items: section.items.filter(item => item && typeof item.image === 'string'),
    }))
    .filter(section => section.items.length > 0)
}

export async function loadContent(slug: string): Promise<ContentData> {
  // A page is either `rox.md` or `rox/index.md`. The second form is what lets
  // a page have sub-pages sitting beside it in the same directory.
  let raw: string | undefined
  for (const candidate of resolveContentFile(slug)) {
    try {
      raw = await fs.readFile(candidate, 'utf-8')
      break
    }
    catch {
      continue
    }
  }

  if (raw === undefined)
    throw error(404, 'Markdown file not found')

  const { data, content } = matter(raw)
  const frontmatter = data as Frontmatter // Cast to Frontmatter type

  // A draft is not part of a production build. It is never in the prerender
  // entry list, so this is only reached if something asks for it directly.
  if (isDraft(frontmatter))
    throw error(404, 'Markdown file not found')

  const blocks = await buildBlocks(content, await draftSlugs(), frontmatter.kit)

  const scene = frontmatter.scene ?? null
  const links = frontmatter.links ?? []
  return { blocks, gallery: parseGallery(frontmatter.gallery), frontmatter, scene, links }
}
