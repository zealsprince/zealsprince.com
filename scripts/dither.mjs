#!/usr/bin/env node
// Renders the masks the zealsprince page cuts its surface with, so the
// printed scene behind it shows through in the scene's own dither.
//
// - dither-edge.png tiles along the top of the article: nothing at the top
//   row, everything by the bottom one
// - dither-side-left.png and -right.png tile down the sides of a wide
//   screen, where the print eats in from the edge
// - dither-notch-left.png and -right.png are the deeper bites it takes
//   where one section ends and the next begins
//
// All are ordered dither on the same 8x8 Bayer matrix, in cells the size of
// one printed pixel of the scene (DITHER_PIXEL in the scene's dials). The
// edge is opaque where the surface stays. The sides and notches are opaque
// where it is cut, since the page subtracts them.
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

// ── The edge ──
// Eased, so most of the strip is already most of the way to solid and the
// first line of text is not sitting in holes
const EDGE_ROWS = 56

await render('dither-edge.png', 8, EDGE_ROWS, (_, row) => {
  const t = row / (EDGE_ROWS - 1)

  return 1 - (1 - t) ** 2.2
})

// ── The sides ──
// Cut from the outer edge inward: gone at the edge, whole by the inner end.
// Eased so most of the strip is nearly whole and only its rim breaks up.
const SIDE_COLUMNS = 32

const inward = (column, columns) => (1 - column / (columns - 1)) ** 2.4

await render('dither-side-left.png', SIDE_COLUMNS, 8, column => inward(column, SIDE_COLUMNS))
await render('dither-side-right.png', SIDE_COLUMNS, 8, column => inward(SIDE_COLUMNS - 1 - column, SIDE_COLUMNS))

// ── The notches ──
// A bite out of the side where two sections part: deepest at the edge and
// halfway up, closing toward the middle of the page and toward the sections
// above and below. Never more than `DEEPEST` of the cells gone.
const NOTCH_COLUMNS = 168
const NOTCH_ROWS = 48
const DEEPEST = 0.82

function bite(column, row) {
  const across = (1 - column / (NOTCH_COLUMNS - 1)) ** 1.6
  const up = Math.sin(Math.PI * (row + 0.5) / NOTCH_ROWS) ** 2

  return across * up * DEEPEST
}

await render('dither-notch-left.png', NOTCH_COLUMNS, NOTCH_ROWS, bite)
await render('dither-notch-right.png', NOTCH_COLUMNS, NOTCH_ROWS, (column, row) => bite(NOTCH_COLUMNS - 1 - column, row))
