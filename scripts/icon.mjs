#!/usr/bin/env node
// Renders the site's icons from static/favicon.svg, which is the drawing
// everything else here comes from.
//
// - favicon.png is the fallback for a browser that will not take the SVG.
// - apple-touch-icon.png is what iOS puts on the home screen. It gets no
//   padding and no transparency, which the drawing already suits.
// - favicon.ico carries 16, 32 and 48 for the browsers and crawlers that
//   still go looking for /favicon.ico on their own.
//
//   npm run icon

import { Buffer } from 'node:buffer'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = path.join(root, 'static', 'favicon.svg')

const PNGS = [
  { file: 'favicon.png', size: 96 },
  { file: 'apple-touch-icon.png', size: 180 },
]

const ICO_SIZES = [16, 32, 48]

// Rasterise at the size asked for rather than scaling one render down, so
// the small ones get the renderer's own hinting
function render(svg, size) {
  return sharp(svg, { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer()
}

/**
 * An ICO holding each PNG whole. The format allows that since Vista, and it
 * keeps the file a tenth of the size of one carrying bitmaps.
 */
function ico(images) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)

  let offset = 6 + images.length * 16

  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16)

    // 256 goes in as 0, which is why the field is a byte wide
    entry.writeUInt8(size >= 256 ? 0 : size, 0)
    entry.writeUInt8(size >= 256 ? 0 : size, 1)
    entry.writeUInt8(0, 2)
    entry.writeUInt8(0, 3)
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(png.length, 8)
    entry.writeUInt32LE(offset, 12)

    offset += png.length

    return entry
  })

  return Buffer.concat([header, ...entries, ...images.map(image => image.png)])
}

const svg = await readFile(source)

for (const { file, size } of PNGS) {
  const out = path.join(root, 'static', file)
  const png = await render(svg, size)

  await writeFile(out, png)
  console.log(`${path.relative(root, out)}  ${size}px  ${Math.round(png.length / 1024)} KB`)
}

const images = await Promise.all(ICO_SIZES.map(async size => ({ size, png: await render(svg, size) })))
const out = path.join(root, 'static', 'favicon.ico')
const file = ico(images)

await writeFile(out, file)
console.log(`${path.relative(root, out)}  ${ICO_SIZES.join(', ')}px  ${Math.round(file.length / 1024)} KB`)
