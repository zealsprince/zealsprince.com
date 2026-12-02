#!/usr/bin/env node
// Turns a capture of the zealsprince scene into the still the page ships
// with: the frame the canvas fades up on, softened and with its colour
// turned down. Each visit has its own colour, so the still can't know it,
// and the canvas brings it along with the detail.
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

// Width of the still. The browser scales it up smooth, which is most of the
// softening, and the blur takes out what is left of the print's cells.
const WIDTH = { tall: 96, wide: 288 }
const BLUR = 1.6
const SATURATION = 0.4

const [capture, theme, shape] = process.argv.slice(2)

if (!capture || !['dark', 'light'].includes(theme) || !WIDTH[shape]) {
  console.error('node scripts/stills.mjs <capture> <dark|light> <tall|wide>')
  process.exit(1)
}

const file = path.join(root, 'static', 'img', 'me', `still-${theme}-${shape}.webp`)

await sharp(capture)
  .resize({ width: WIDTH[shape] })
  .blur(BLUR)
  .modulate({ saturation: SATURATION })
  .webp({ quality: 82 })
  .toFile(file)

console.log(path.relative(root, file))
