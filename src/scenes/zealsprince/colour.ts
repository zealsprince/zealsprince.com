import type { Vector3 } from 'three'
import { Color, Matrix4 } from 'three'

// The composer tone maps the whole frame in OutputPass, background and all,
// so the palette colour set straight would come out greyed and off the CSS.
// This runs three's AgX in reverse to find what to feed in so the page
// colour comes out. Same constants as AgXToneMapping in three's shader
// chunk, matrices written column by column like the GLSL.
type Triple = [number, number, number]

const SRGB_TO_REC2020: Triple[] = [[0.6274, 0.0691, 0.0164], [0.3293, 0.9195, 0.0880], [0.0433, 0.0113, 0.8956]]
const REC2020_TO_SRGB: Triple[] = [[1.6605, -0.1246, -0.0182], [-0.5876, 1.1329, -0.1006], [-0.0728, -0.0083, 1.1187]]
const AGX_INSET: Triple[] = [[0.856627153315983, 0.137318972929847, 0.11189821299995], [0.0951212405381588, 0.761241990602591, 0.0767994186031903], [0.0482516061458583, 0.101439036467562, 0.811302368396859]]
const AGX_OUTSET: Triple[] = [[1.1271005818144368, -0.1413297634984383, -0.14132976349843826], [-0.11060664309660323, 1.157823702216272, -0.11060664309660294], [-0.016493938717834573, -0.016493938717834257, 1.2519364065950405]]
const AGX_MIN_EV = -12.47393
const AGX_MAX_EV = 4.026069

function times(columns: Triple[], v: Triple): Triple {
  return [0, 1, 2].map(i => columns[0][i] * v[0] + columns[1][i] * v[1] + columns[2][i] * v[2]) as Triple
}

function invert(columns: Triple[]): Triple[] {
  const m = new Matrix4().set(
    columns[0][0],
    columns[1][0],
    columns[2][0],
    0,
    columns[0][1],
    columns[1][1],
    columns[2][1],
    0,
    columns[0][2],
    columns[1][2],
    columns[2][2],
    0,
    0,
    0,
    0,
    1,
  ).invert().elements

  // Matrix4 elements are column major already
  return [[m[0], m[1], m[2]], [m[4], m[5], m[6]], [m[8], m[9], m[10]]]
}

function contrast(x: number) {
  const x2 = x * x
  const x4 = x2 * x2

  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232
}

// The sigmoid only ever runs on 0 to 1, and climbs the whole way
function uncontrast(y: number) {
  let low = 0
  let high = 1

  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2

    if (contrast(middle) < y)
      low = middle
    else
      high = middle
  }

  return (low + high) / 2
}

const FROM_SRGB_OUT = invert(REC2020_TO_SRGB)
const FROM_OUTSET = invert(AGX_OUTSET)
const FROM_INSET = invert(AGX_INSET)
const TO_SRGB_IN = invert(SRGB_TO_REC2020)

/** The linear colour that AgX turns into `target` */
export function untoneMap(target: Color): Color {
  let v = times(FROM_SRGB_OUT, [target.r, target.g, target.b])
  v = v.map(x => Math.max(0, x) ** (1 / 2.2)) as Triple
  v = times(FROM_OUTSET, v)
  v = v.map(x => 2 ** (uncontrast(x) * (AGX_MAX_EV - AGX_MIN_EV) + AGX_MIN_EV)) as Triple
  v = times(FROM_INSET, v)
  v = times(TO_SRGB_IN, v)

  return new Color().setRGB(Math.max(0, v[0]), Math.max(0, v[1]), Math.max(0, v[2]))
}

// Hex to the plain 0 to 1 numbers the screen uses, with no colour management
export function onScreen(hex: string, into: Vector3) {
  const value = Number.parseInt(hex.slice(1), 16)

  into.set(((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255)
}
