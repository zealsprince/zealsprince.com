#!/usr/bin/env node
// Renders the masks the zealsprince page cuts its surface with, so the
// printed scene behind it shows through.
//
// - dither-edge.png tiles along the top of the article: nothing at the top
//   row, everything by the bottom one. Ordered dither on an 8x8 Bayer
//   matrix, in cells the size of one printed pixel of the scene
//   (DITHER_PIXEL in the scene's dials). Opaque where the surface stays.
// - surface-clouds.png is the loose cloud the surface thins in further
//   down. Soft, with no dither of its own: the page scrolls over the print,
//   and a cut with hard cells crawls against the print's cells as it goes.
//   Opaque where the surface thins, since the page subtracts it. It tiles.
// - dither-tile.svg is the matrix itself, one grey square a cell, which the
//   page lays over the still it shows while the scene loads, so the still
//   is in the print's grain. A vector, so its cells stay hard-edged at any
//   pixel density beside a still that has to scale soft. The page sets its
//   size, eight printed pixels a side.
//
//   npm run dither

import { Buffer } from 'node:buffer'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'static/img/me')

// CSS pixels to a cell
const CELL = 3

// Each level of the matrix is the one below it four times over
function bayer(order) {
  let matrix = [[0]]

  for (let n = 0; n < order; n++) {
    const size = matrix.length
    const next = Array.from({ length: size * 2 }, () => Array.from({ length: size * 2 }).fill(0))

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const v = matrix[y][x] * 4

        next[y][x] = v
        next[y][x + size] = v + 2
        next[y + size][x] = v + 3
        next[y + size][x + size] = v + 1
      }
    }

    matrix = next
  }

  const levels = matrix.length ** 2

  return matrix.map(row => row.map(v => (v + 0.5) / levels))
}

const MATRIX = bayer(3)

// A white image whose alpha is 255 wherever `cover` beats the matrix
async function render(name, columns, rows, cover) {
  const width = columns * CELL
  const height = rows * CELL
  const pixels = Buffer.alloc(width * height * 4, 255)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const column = Math.floor(x / CELL)
      const row = Math.floor(y / CELL)
      const on = cover(column, row) > MATRIX[row % 8][column % 8]

      pixels[(y * width + x) * 4 + 3] = on ? 255 : 0
    }
  }

  const file = path.join(out, name)
  const info = await sharp(pixels, { raw: { width, height, channels: 4 } })
    .png({ compressionLevel: 9, palette: true, colours: 2 })
    .toFile(file)

  console.log(`${name}: ${width}x${height}, ${info.size} bytes`)
}

// ── The tile ──
const squares = MATRIX.flatMap((row, y) => row.map((value, x) => {
  const grey = Math.round(value * 255)

  return `<rect x="${x}" y="${y}" width="1" height="1" fill="rgb(${grey},${grey},${grey})"/>`
}))

const tile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges">${squares.join('')}</svg>\n`

await writeFile(path.join(out, 'dither-tile.svg'), tile)
console.log(`dither-tile.svg: ${tile.length} bytes`)

// ── The edge ──
// Eased, so most of the strip is already most of the way to solid and the
// first line of text is not sitting in holes
const EDGE_ROWS = 56

await render('dither-edge.png', 8, EDGE_ROWS, (_, row) => {
  const t = row / (EDGE_ROWS - 1)

  return 1 - (1 - t) ** 2.2
})

// ── The clouds ──
// Three octaves of noise that wrap at the edges, so the tile repeats with no
// seam. Small, and stretched by the page: stretching is what keeps it soft.
const CLOUD = { width: 192, height: 288 }

// A deterministic stream, so a rerun gives the same clouds
function seeded(seed) {
  let state = seed

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296

    return state / 4294967296
  }
}

// Value noise on a grid of random corners that wraps round
function wrapped(seed, columns, rows) {
  const rand = seeded(seed)
  const corners = Array.from({ length: columns * rows }, rand)
  const at = (x, y) => corners[(y % rows) * columns + (x % columns)]
  const ease = t => t * t * (3 - 2 * t)

  return (u, v) => {
    const x = u * columns
    const y = v * rows
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const fx = ease(x - x0)
    const fy = ease(y - y0)

    return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy)
      + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
  }
}

const octaves = [wrapped(11, 2, 3), wrapped(23, 4, 6), wrapped(37, 8, 12)]
function smooth(low, high, value) {
  const t = Math.min(1, Math.max(0, (value - low) / (high - low)))

  return t * t * (3 - 2 * t)
}

const cloud = Buffer.alloc(CLOUD.width * CLOUD.height * 4, 255)

for (let y = 0; y < CLOUD.height; y++) {
  for (let x = 0; x < CLOUD.width; x++) {
    const u = x / CLOUD.width
    const v = y / CLOUD.height
    const lumps = octaves[0](u, v) * 0.55 + octaves[1](u, v) * 0.3 + octaves[2](u, v) * 0.15

    // Most of the tile stays whole. The cloud is the upper part of the noise.
    cloud[(y * CLOUD.width + x) * 4 + 3] = Math.round(smooth(0.5, 0.74, lumps) * 255)
  }
}

const cloudInfo = await sharp(cloud, { raw: { width: CLOUD.width, height: CLOUD.height, channels: 4 } })
  .png({ compressionLevel: 9 })
  .toFile(path.join(out, 'surface-clouds.png'))

console.log(`surface-clouds.png: ${CLOUD.width}x${CLOUD.height}, ${cloudInfo.size} bytes`)
