#!/usr/bin/env node
// Renders the social cards in static/og, one per page listed in `cards`.
//
// Each card is composed from the page's own assets under static/img/<slug>/,
// the dark side of its palette in src/lib/palettes.ts, and its frontmatter
// heading. Text is set in Commissioner, the site's font, as glyph outlines:
// sharp's SVG renderer picks fonts through the OS on macOS and through
// fontconfig on Linux, so leaving text to it would make the cards depend on
// what the machine happens to have installed.
//
//   npm run og

import { Buffer } from 'node:buffer'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as fontkit from 'fontkit'
import matter from 'gray-matter'
import sharp from 'sharp'
import woff2 from 'wawoff2'
import { getPalette } from '../src/lib/palettes.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)

const W = 1200
const H = 630
const MARGIN = 80
const MAX_BYTES = 150 * 1024

// ── Cards ──────────────────────────────────────────────────────────────────

/**
 * One entry per page. `description` is the card's one-liner, kept here rather
 * than taken from the frontmatter because the SEO description runs longer than
 * a card has room for. Image paths are root-relative, as in content.
 */
const cards = {
  'index': {
    description: 'Software engineer and architect. Cloud platforms by day, a music player, game mods and a community the rest of the time.',
    stats: [
      { value: '10+', label: 'Years building software' },
      { value: '3.4M', label: 'Mod downloads' },
      { value: '2013', label: 'Hivecom running since' },
    ],
  },
  'rox': {
    description: 'A desktop music player for large, carefully tagged local libraries. Rust on gpui, gapless, panels you compose yourself.',
    panel: { image: '/img/rox/default-dark-1024.webp', position: 'left top' },
  },
  'lethal-company': {
    description: 'Locker and Malfunctions. Two mods with 3.4 million downloads between them, both still maintained.',
    panel: { image: '/img/lethal-company/art.webp', position: 'centre' },
    icons: ['/img/lethal-company/locker.png', '/img/lethal-company/malfunctions.png'],
  },
  'tenacity': {
    description: 'The cloud security and cost company I co-founded. Two products on a Go platform with a rule language of its own.',
    panel: { image: '/img/tenacity/ctrl-home-dark-1800.webp', position: 'left top' },
  },
  'hivecom': {
    description: 'A community of friends since 2013. Our own IRC and TeamSpeak, Discord bridged in, and an open-source platform behind it.',
    mark: { image: '/img/hivecom/globe.svg', width: 820 },
  },
  'catlinman': {
    description: 'The handle before this one, 2013 to 2020. Music visuals, animation, game jams and a long tail of open source.',
    panel: { image: '/img/catlinman/visuals.webp', position: 'centre' },
  },
  'me': {
    description: 'Game development, modding, cover art and digital art. Home of the Lethal Company mods and the album covers.',
    covers: ['/img/me/camellia.webp', '/img/me/silent-poets.webp', '/img/me/a-rival.webp'],
  },
}

// ── Type ───────────────────────────────────────────────────────────────────

/**
 * Commissioner ships as a variable woff2 whose default instance is Thin, so a
 * weight has to be instanced explicitly. fontkit can only instance a plain
 * TTF, hence the decompression step.
 */
async function loadFont() {
  const pkg = path.dirname(require.resolve('@fontsource-variable/commissioner/package.json'))
  const file = path.join(pkg, 'files', 'commissioner-latin-wght-normal.woff2')
  const ttf = Buffer.from(await woff2.decompress(await readFile(file)))
  const base = fontkit.create(ttf)

  const cache = new Map()
  return {
    unitsPerEm: base.unitsPerEm,
    at(weight) {
      if (!cache.has(weight))
        cache.set(weight, base.getVariation({ wght: weight }))

      return cache.get(weight)
    },
  }
}

/** Width of a run in pixels, including tracking. */
function measure(font, style, text) {
  const run = font.at(style.weight).layout(text)
  const scale = style.size / font.unitsPerEm
  const advance = run.positions.reduce((sum, p) => sum + p.xAdvance, 0)

  return advance * scale + (style.tracking ?? 0) * style.size * text.length
}

/** Greedy word wrap. Returns the lines, never more than `maxLines` of them. */
function wrap(font, style, text, maxWidth, maxLines = Infinity) {
  const lines = []
  let line = ''

  for (const word of text.split(' ')) {
    const candidate = line ? `${line} ${word}` : word

    if (measure(font, style, candidate) <= maxWidth || !line) {
      line = candidate
      continue
    }

    lines.push(line)
    line = word
  }

  if (line)
    lines.push(line)

  // A lone word never wraps, so it can still be too wide for the column
  const overflow = lines.some(l => measure(font, style, l) > maxWidth)

  return lines.length > maxLines || overflow ? null : lines
}

/** Shrink `style.size` until the text wraps within `maxLines`. */
function fit(font, style, text, maxWidth, maxLines, minSize) {
  for (let size = style.size; size >= minSize; size -= 2) {
    const lines = wrap(font, { ...style, size }, text, maxWidth, maxLines)
    if (lines)
      return { size, lines }
  }

  return { size: minSize, lines: wrap(font, { ...style, size: minSize }, text, Infinity) }
}

/** One line of text as SVG paths, anchored at the baseline. */
function textPath(font, style, text, x, y) {
  const face = font.at(style.weight)
  const run = face.layout(text)
  const scale = style.size / font.unitsPerEm
  const track = (style.tracking ?? 0) * font.unitsPerEm
  const glyphs = []
  let pen = 0

  for (let i = 0; i < run.glyphs.length; i++) {
    const d = run.glyphs[i].path.toSVG()
    const { xOffset, yOffset, xAdvance } = run.positions[i]

    if (d)
      glyphs.push(`<path transform="translate(${pen + xOffset} ${yOffset})" d="${d}"/>`)

    pen += xAdvance + track
  }

  return `<g fill="${style.fill}" transform="translate(${x} ${y}) scale(${scale} ${-scale})">${glyphs.join('')}</g>`
}

// ── Images ─────────────────────────────────────────────────────────────────

function asset(rootRelative) {
  return path.join(root, 'static', rootRelative)
}

/** Alpha mask for rounded corners, as a PNG buffer. */
function roundedMask(width, height, radius) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">`
    + `<rect width="${width}" height="${height}" rx="${radius}" fill="#fff"/></svg>`

  return sharp(Buffer.from(svg)).png().toBuffer()
}

/**
 * An image cropped to cover a box, with rounded corners. The box may hang off
 * the right edge of the card, so the part outside is trimmed here: sharp's
 * composite refuses an overlay that doesn't fit the base.
 */
async function panelLayer(src, box, radius, position) {
  const visible = Math.min(box.width, W - box.left)
  let image = sharp(asset(src)).resize(box.width, box.height, { fit: 'cover', position })

  if (radius > 0)
    image = image.composite([{ input: await roundedMask(box.width, box.height, radius), blend: 'dest-in' }])

  const png = await image.png().toBuffer()
  const trimmed = await sharp(png).extract({ left: 0, top: 0, width: visible, height: box.height }).png().toBuffer()

  return { input: trimmed, left: box.left, top: box.top }
}

/** A single-colour SVG shape, recoloured to `colour` through its own alpha. */
async function tintedMark(src, width, colour) {
  const shape = await sharp(asset(src), { density: 72 }).resize({ width }).ensureAlpha().png().toBuffer()
  const meta = await sharp(shape).metadata()

  return sharp({ create: { width: meta.width, height: meta.height, channels: 4, background: colour } })
    .composite([{ input: shape, blend: 'dest-in' }])
    .png()
    .toBuffer()
}

/** SVG stroke matching a panel box, drawn over the image so it isn't cropped. */
function outline(box, radius, colour) {
  return `<rect x="${box.left + 1}" y="${box.top + 1}" width="${box.width - 2}" height="${box.height - 2}"`
    + ` rx="${radius}" fill="none" stroke="${colour}" stroke-width="2"/>`
}

// ── Composition ────────────────────────────────────────────────────────────

async function render(slug, card, font) {
  const source = await readFile(path.join(root, 'content', `${slug}.md`), 'utf8')
  const { data: frontmatter } = matter(source)
  const palette = getPalette(frontmatter.style, 'dark')
  const radius = palette.borderRadius === '0' ? 0 : 16

  const heading = (frontmatter.heading ?? slug).toUpperCase()
  const columnWidth = card.panel || card.mark || card.covers ? 520 : W - MARGIN * 2

  const kickerStyle = { size: 22, weight: 500, tracking: 0.12, fill: palette.link }
  const headingStyle = { size: 96, weight: 200, tracking: 0.02, fill: palette.primary }
  const bodyStyle = { size: 28, weight: 400, fill: palette.text }

  const title = fit(font, headingStyle, heading, columnWidth, 2, 56)
  const body = wrap(font, bodyStyle, card.description, columnWidth)

  // Vertical rhythm of the text column, centred on the card
  const headingLine = title.size * 1.05
  const bodyLine = bodyStyle.size * 1.45
  const iconRow = card.icons ? 72 + 36 : 0
  const statsRow = card.stats ? 150 : 0
  const blockHeight = 40 + title.lines.length * headingLine + 28 + body.length * bodyLine + iconRow + statsRow
  let y = Math.round((H - blockHeight) / 2) + kickerStyle.size

  const text = []
  text.push(textPath(font, kickerStyle, 'ZEALSPRINCE.COM', MARGIN, y))
  y += 40

  for (const line of title.lines) {
    y += headingLine
    text.push(textPath(font, { ...headingStyle, size: title.size }, line, MARGIN, y - headingLine * 0.2))
  }

  y += 28
  for (const line of body) {
    y += bodyLine
    text.push(textPath(font, bodyStyle, line, MARGIN, y - bodyLine * 0.35))
  }

  const layers = []

  if (card.icons) {
    y += 36
    for (const [i, src] of card.icons.entries()) {
      const box = { left: MARGIN + i * 88, top: Math.round(y), width: 72, height: 72 }
      layers.push(await panelLayer(src, box, 12, 'centre'))
    }
  }

  if (card.stats) {
    y += 60
    const valueStyle = { size: 56, weight: 200, fill: palette.primary }
    const labelStyle = { size: 16, weight: 500, tracking: 0.08, fill: palette.link }
    let x = MARGIN

    for (const stat of card.stats) {
      text.push(textPath(font, valueStyle, stat.value, x, y + 44))
      text.push(textPath(font, labelStyle, stat.label.toUpperCase(), x, y + 76))
      x += Math.max(measure(font, valueStyle, stat.value), measure(font, labelStyle, stat.label.toUpperCase())) + 72
    }
  }

  if (card.panel) {
    const box = { left: 680, top: 80, width: 640, height: H - 160 }
    layers.push(await panelLayer(card.panel.image, box, radius, card.panel.position))
    text.push(outline(box, radius, palette.secondary))
  }

  if (card.mark) {
    const mark = await tintedMark(card.mark.image, card.mark.width, palette.link)
    const meta = await sharp(mark).metadata()
    const left = 660
    const visible = W - left
    const trimmed = await sharp(mark).extract({ left: 0, top: 0, width: visible, height: meta.height }).png().toBuffer()
    layers.push({ input: trimmed, left, top: Math.round((H - meta.height) / 2) })
  }

  if (card.covers) {
    // Three squares stepping down and to the right, each over the last
    for (const [i, src] of card.covers.entries()) {
      const box = { left: 650 + i * 160, top: 75 + i * 100, width: 280, height: 280 }
      layers.push(await panelLayer(src, box, radius, 'centre'))
      text.push(outline(box, radius, palette.secondary))
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${text.join('')}</svg>`
  layers.push({ input: Buffer.from(svg), left: 0, top: 0 })

  const card_ = sharp({ create: { width: W, height: H, channels: 3, background: palette.background } })
    .composite(layers)
  const flat = await card_.png().toBuffer()

  // Step the quality down until the file fits the budget
  for (let quality = 88; quality >= 50; quality -= 4) {
    const jpeg = await sharp(flat).jpeg({ quality, mozjpeg: true }).toBuffer()
    if (jpeg.length <= MAX_BYTES || quality === 50)
      return { jpeg, quality }
  }
}

const font = await loadFont()

for (const [slug, card] of Object.entries(cards)) {
  const { jpeg, quality } = await render(slug, card, font)
  const out = path.join(root, 'static', 'og', `${slug}.jpg`)
  await writeFile(out, jpeg)
  console.log(`${path.relative(root, out)}  ${Math.round(jpeg.length / 1024)} KB  q${quality}`)
}
