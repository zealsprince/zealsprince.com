import type { Handle } from '@sveltejs/kit'
import fs from 'node:fs'
import path from 'node:path'
import { SCENE_FILES } from '$/scenes'
import { building } from '$app/environment'
import { base } from '$app/paths'

// The prerender tidies each page's head with what only the client build
// knows: which chunks hold what.
//
// - A scene loads on demand, so a page without one never downloads three.js.
//   SvelteKit only preloads a page's static imports, which would leave a
//   page with a scene fetching three after the app has started instead of
//   alongside it. So that page gets its scene's chunks preloaded here.
// - SvelteKit links the stylesheet of every module a page could import, so
//   every page shipped every kit's styles. A page keeps its own kit's and
//   loses the rest. Arriving on another page in the browser, its kit brings
//   its stylesheet along when it loads.
//
// Without the manifest the page goes out as SvelteKit wrote it, which still
// works, a little slower.

interface Chunk {
  file: string
  isEntry?: boolean
  imports?: string[]
  css?: string[]
}

type Manifest = Record<string, Chunk>

const MANIFEST = path.resolve('.svelte-kit/output/client/.vite/manifest.json')
const KIT = /^src\/kits\/[^/]+\/index\.ts$/

let manifest: Manifest | null | undefined

function readManifest(): Manifest | null {
  if (manifest === undefined)
    manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf-8')) : null

  return manifest ?? null
}

/** A chunk and everything it imports statically, by manifest key */
function closure(chunks: Manifest, key: string, seen = new Set<string>()): Set<string> {
  if (seen.has(key) || !chunks[key])
    return seen

  seen.add(key)

  for (const imported of chunks[key].imports ?? [])
    closure(chunks, imported, seen)

  return seen
}

function stylesheets(chunks: Manifest, keys: Iterable<string>): Set<string> {
  const files = new Set<string>()

  for (const key of keys) {
    for (const file of chunks[key]?.css ?? [])
      files.add(file)
  }

  return files
}

function preloadScene(html: string, chunks: Manifest): string {
  const scene = /data-scene="(\w+)"/.exec(html)?.[1] as keyof typeof SCENE_FILES | undefined
  const file = scene && SCENE_FILES[scene]

  if (!file)
    return html

  const key = `src/scenes/${file.replace(/^\.\//, '')}`

  // SvelteKit's own preloads stay, and are not listed twice
  const links = [...closure(chunks, key)]
    .map(chunk => chunks[chunk].file)
    .filter(script => script.endsWith('.js') && !html.includes(script))
    .map(script => `<link rel="modulepreload" href="${base}/${script}">`)

  return html.replace('</head>', `${links.join('')}</head>`)
}

function trimKitStyles(html: string, chunks: Manifest): string {
  const kit = /<main[^>]*data-kit="([\w-]+)"/.exec(html)?.[1]
  const keys = Object.keys(chunks)

  // Whatever the app's entries and pages import statically always stays,
  // even when a kit shares it
  const kept = stylesheets(chunks, keys.filter(key => chunks[key].isEntry).flatMap(key => [...closure(chunks, key)]))

  if (kit)
    stylesheets(chunks, closure(chunks, `src/kits/${kit}/index.ts`)).forEach(file => kept.add(file))

  const dropped = stylesheets(chunks, keys.filter(key => KIT.test(key)).flatMap(key => [...closure(chunks, key)]))

  return [...dropped]
    .filter(file => !kept.has(file))
    .reduce((page, file) => page.replace(new RegExp(`<link[^>]*href="[^"]*${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'g'), ''), html)
}

export const handle: Handle = async ({ event, resolve }) => {
  if (!building)
    return resolve(event)

  return resolve(event, {
    transformPageChunk: ({ html }) => {
      const chunks = readManifest()

      if (!chunks || !html.includes('</head>'))
        return html

      return trimKitStyles(preloadScene(html, chunks), chunks)
    },
  })
}
