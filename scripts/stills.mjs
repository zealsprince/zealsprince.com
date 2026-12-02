#!/usr/bin/env node
// Turns a capture of the zealsprince scene into the still the page ships
// with: the frame the canvas fades up on, softened and with its colour
// taken out. Each visit has its own colour, so the still can't know it, and
// the page washes it in that colour instead: see .scene::before in the me
// kit's stylesheet.
//
// A capture is the top half of the canvas, the hero's screen, drawn into a
// 2D canvas a few hundred pixels across on the frame the canvas first fades
// up on. Nothing moves before that frame, so it is the same frame on every
// visit. Take one per theme, portrait and landscape.
//
//   node scripts/stills.mjs <capture> <dark|light> <tall|wide>

import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// Width of the still. The browser scales it up smooth, and the blur takes
// out the print's cells and any edge a block of the encoder could leave.
// Much smaller than this and the scaling shows on a phone as a grid.
const WIDTH = { tall: 192, wide: 576 }
const BLUR = 4
const QUALITY = 90

const [capture, theme, shape] = process.argv.slice(2)

if (!capture || !['dark', 'light'].includes(theme) || !WIDTH[shape]) {
  console.error('node scripts/stills.mjs <capture> <dark|light> <tall|wide>')
  process.exit(1)
}

const file = path.join(root, 'static', 'img', 'me', `still-${theme}-${shape}.webp`)

await sharp(capture)
  .resize({ width: WIDTH[shape] })
  .blur(BLUR)
  .grayscale()
  .webp({ quality: QUALITY })
  .toFile(file)

console.log(path.relative(root, file))
