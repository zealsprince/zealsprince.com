import { contentIndex, HOME_SLUG, navigationItems } from '$lib/server/content'
import { pageUrl } from '$lib/site'

export const prerender = true

// The layout sets 'always', which would emit this as llms.txt/index.html
export const trailingSlash = 'never'

// Follows the llms.txt proposal (https://llmstxt.org), built from the content
// frontmatter so new pages show up without touching this file.
export async function GET() {
  const pages = await navigationItems()
  const index = await contentIndex()

  // Nav items don't carry the description, so pull it from the full entries
  const bySlug = new Map(index.map(entry => [entry.slug, entry.frontmatter]))
  const links = bySlug.get(HOME_SLUG)?.links ?? []

  const lines = [
    '# zealsprince',
    '',
    '> The personal website of Andrew Lake, known as zealsprince: a software engineer and architect, digital artist and music producer. He previously went by Catlinman, whose legacy site lives at https://catlinman.com.',
    '',
    '## Pages',
    '',
    ...pages.map((page) => {
      const description = bySlug.get(page.slug)?.description
      return `- [${page.heading || page.slug}](${pageUrl(page.slug)})${description ? `: ${description}` : ''}`
    }),
    '',
    '## Links',
    '',
    ...links.map(link => `- [${link.name}](${link.url})`),
    '',
  ]

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
