#!/usr/bin/env node
// Renders the two masks the zealsprince page cuts its surface with, so the
// printed scene behind it shows through in the scene's own dither.
//
// - dither-edge.png tiles along the top of the article: nothing at the top
//   row, everything by the bottom one
// - dither-holes.png is a loose cluster of thin patches, placed a few times
//   down the page
//
// Both are ordered dither on the same 8x8 Bayer matrix, in cells the size of
// one printed pixel of the scene (DITHER_PIXEL in the scene's dials).
//
//   npm run dither

import { Buffer } from 'node:buffer'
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

// Seeded, so a rerun gives the same patches
function seeded(seed) {
  let state = seed

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296

    return state / 4294967296
  }
}

// Value noise on a grid of random corners
function noise(seed, grid) {
  const rand = seeded(seed)
  const corners = Array.from({ length: (grid + 1) ** 2 }, rand)
  const at = (x, y) => corners[y * (grid + 1) + x]
  const ease = t => t * t * (3 - 2 * t)

  return (u, v) => {
    const x = Math.min(u * grid, grid - 1e-6)
    const y = Math.min(v * grid, grid - 1e-6)
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const fx = ease(x - x0)
    const fy = ease(y - y0)

    return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy)
      + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
  }
}

// ── The edge ──
// Eased, so most of the strip is already most of the way to solid and the
// first line of text is not sitting in holes
const EDGE_ROWS = 56

await render('dither-edge.png', 8, EDGE_ROWS, (_, row) => {
  const t = row / (EDGE_ROWS - 1)

  return 1 - (1 - t) ** 2.2
})

// ── The holes ──
// Opaque where the surface is cut. Two scales of noise under a round
// falloff, thresholded so it breaks into a few patches, and never more than
// `DEEPEST` of the cells gone, so text over one still reads.
const HOLE_CELLS = 160
const DEEPEST = 0.62
const coarse = noise(7, 4)
const fine = noise(19, 11)

await render('dither-holes.png', HOLE_CELLS, HOLE_CELLS, (column, row) => {
  const u = column / (HOLE_CELLS - 1)
  const v = row / (HOLE_CELLS - 1)
  const fromCentre = Math.hypot(u - 0.5, v - 0.5) * 2
  const falloff = Math.max(0, 1 - fromCentre ** 2)
  const lumps = coarse(u, v) * 0.7 + fine(u, v) * 0.3

  return Math.max(0, (lumps - 0.38) / 0.4) * falloff * DEEPEST
})
