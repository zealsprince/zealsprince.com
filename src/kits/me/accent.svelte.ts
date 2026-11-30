// The page picks one colour per visit and runs with it: the links, the
// backdrop and the light on the crystal all come from the same hue. Shared by
// the stage, which puts it on the page, and the scene, which paints with it.

/**
 * The hue in degrees, and the highlight in each theme as hex. The defaults
 * are the palette's own, which is what the prerendered page ships with.
 */
export const accent = $state({
  hue: 62,
  dark: '#f0a64a',
  light: '#9a4a12',
})

// Lightness and chroma of the highlight per theme, in OKLCH. Bright on the
// dark page, deep on the cream one, so either reads as a link.
const HIGHLIGHT = {
  dark: { l: 0.8, c: 0.14 },
  light: { l: 0.47, c: 0.13 },
}

function channel(linear: number): number {
  const v = Math.min(1, Math.max(0, linear))
  const gamma = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055

  return Math.round(gamma * 255)
}

/** OKLCH to sRGB hex, clipped to the gamut. Hue in degrees. */
export function oklch(l: number, c: number, hue: number): string {
  const h = (hue * Math.PI) / 180
  const a = c * Math.cos(h)
  const b = c * Math.sin(h)

  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3

  const red = 4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short
  const green = -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short
  const blue = -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short

  return `#${[red, green, blue].map(v => channel(v).toString(16).padStart(2, '0')).join('')}`
}

/** A shade of the visit's colour: its hue turned by `shift` degrees. */
export function tone(l: number, c: number, shift = 0): string {
  return oklch(l, c, accent.hue + shift)
}

// Picking the hue evenly round the OKLCH wheel does not give colours that
// look evenly spread. Green, blue and purple each hold a wide arc of it,
// and on the dark page orange and yellow sink to brown and olive, so most
// visits come out green, blue or purple. These bounds cut the wheel into
// eight families that read apart on the page, each as likely as the next:
// rose, red, ember, green, teal, blue, violet, magenta. Placed by eye.
const FAMILIES = [-10, 15, 40, 75, 165, 205, 265, 305, 350]

// Each visit steps this share of the way round the families from the last,
// the golden ratio, which never lands near where it has just been and
// covers the wheel evenly however many visits there are. `JITTER` keeps the
// colours from being the same handful in rotation.
const STEP = 0.618034
const JITTER = 0.05
const REMEMBER = 'zealsprince-accent'

/** Where a 0 to 1 walk round the families lands on the wheel, in degrees */
function familyHue(walk: number): number {
  const at = (((walk % 1) + 1) % 1) * (FAMILIES.length - 1)
  const i = Math.floor(at)
  const hue = FAMILIES[i] + (FAMILIES[i + 1] - FAMILIES[i]) * (at - i)

  return Math.round((hue + 360) % 360)
}

// The last visit's place in the walk. Storage can be blocked or empty, and
// then this visit simply starts anywhere.
function lastWalk(): number | undefined {
  try {
    const stored = Number.parseFloat(localStorage.getItem(REMEMBER) ?? '')

    return Number.isFinite(stored) ? stored : undefined
  }
  catch {
    return undefined
  }
}

/** A new colour for this visit, well away from the last one */
export function pickAccent() {
  const last = lastWalk()
  const walk = last === undefined ? Math.random() : (last + STEP + (Math.random() * 2 - 1) * JITTER) % 1

  try {
    localStorage.setItem(REMEMBER, walk.toFixed(4))
  }
  catch {
    // Nothing to remember it in, the next visit starts anywhere
  }

  accent.hue = familyHue(walk)
  accent.dark = oklch(HIGHLIGHT.dark.l, HIGHLIGHT.dark.c, accent.hue)
  accent.light = oklch(HIGHLIGHT.light.l, HIGHLIGHT.light.c, accent.hue)
}
