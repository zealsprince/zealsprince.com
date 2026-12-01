import type { Theme } from '$/lib/palettes'
import { StaticState } from './studio'

// The live dials, one class per group, editable in Threlte Studio and saved
// back into this file. Read them, never write them: Studio owns the values.
// Pairs that differ per theme are two fields, Light and Dark.

export function byTheme(mode: Theme, light: number, dark: number) {
  return mode === 'light' ? light : dark
}

// ── Stage ──
class Stage extends StaticState {
  /** Camera distance. At 10 with a 35 degree fov the z = 0 plane is 6.3 units tall. @min 4 @max 30 @step 0.1 */
  cameraZ = $state(10)

  /** Vertical field of view in degrees @min 10 @max 90 @step 1 */
  fov = $state(35)

  /** Share of the stage box height the specimen fills @min 0.3 @max 1.5 @step 0.01 */
  fillHeight = $state(0.96)

  /** Share of the stage box width the specimen fills @min 0.3 @max 1.5 @step 0.01 */
  fillWidth = $state(0.94)

  /** Height of the box the specimen is fitted into, in rig units @min 1 @max 12 @step 0.1 */
  compositionHeight = $state(5.9)

  /** Width of the box the specimen is fitted into, in rig units @min 1 @max 12 @step 0.1 */
  compositionWidth = $state(4.2)

  /** How far the specimen is lifted inside the box @min -3 @max 3 @step 0.01 */
  specimenY = $state(0.5)

  /** How fast the specimen turns on its own, radians per second @min 0 @max 1 @step 0.01 */
  idleSpin = $state(0.12)

  /** How far the specimen leans toward the camera at rest, in radians @min -1 @max 1 @step 0.01 */
  restPitch = $state(0.14)

  /** How fast a flick of the crystal dies away, per second @min 0.1 @max 10 @step 0.1 */
  inertiaDecay = $state(1.6)

  /** Seconds the specimen takes to fade in once its shaders are ready @min 0 @max 5 @step 0.1 */
  fadeIn = $state(1.2)

  /** The most frames a second the scene draws on a fast display @min 10 @max 240 @step 1 */
  maxFps = $state(60)
}

// ── Lights ──
class Lights extends StaticState {
  /** Key light position, also what the glints answer to */
  key = $state({ x: 3, y: 5, z: 4 })

  /** Key light intensity @min 0 @max 10 @step 0.1 */
  keyIntensity = $state(3)

  /** Rim light position, behind on the left, in the visit's colour */
  rim = $state({ x: -4, y: 1.5, z: -3 })

  /** Rim light intensity @min 0 @max 10 @step 0.1 */
  rimIntensity = $state(2.2)

  /** Ambient light intensity @min 0 @max 3 @step 0.01 */
  ambient = $state(0.3)

  /** The lamp among the flowers, on the cream page @min 0 @max 30 @step 0.1 */
  lanternLight = $state(5)

  /** The lamp among the flowers, on the dark page @min 0 @max 30 @step 0.1 */
  lanternDark = $state(9)

  /** How far the lamp reaches @min 0 @max 20 @step 0.1 */
  lanternDistance = $state(6)

  /** How fast the lamp falls off with distance @min 0 @max 4 @step 0.05 */
  lanternDecay = $state(1.6)

  /** How strongly the room built for reflections lights the scene, cream page @min 0 @max 4 @step 0.05 */
  environmentLight = $state(1.1)

  /** How strongly the room built for reflections lights the scene, dark page @min 0 @max 4 @step 0.05 */
  environmentDark = $state(1.5)

  /** How much of the lamp's colour bounces onto the island's underside, cream page @min 0 @max 2 @step 0.01 */
  bounceLight = $state(0.18)

  /** How much of the lamp's colour bounces onto the island's underside, dark page @min 0 @max 2 @step 0.01 */
  bounceDark = $state(0.45)

  /** How dark the island's underside gets @min 0 @max 1 @step 0.01 */
  undersideDark = $state(0.42)
}

// ── Tints ──
class Tints extends StaticState {
  /** OKLCH lightness of the tint the crystal picks up the deeper light goes, cream page @min 0 @max 1 @step 0.01 */
  glassLightL = $state(0.78)

  /** OKLCH chroma of the crystal's tint, cream page @min 0 @max 0.4 @step 0.005 */
  glassLightC = $state(0.04)

  /** Depth the crystal's tint builds over, cream page. Shorter is stronger. @min 0.1 @max 20 @step 0.1 */
  glassLightDistance = $state(4)

  /** OKLCH lightness of the crystal's tint, dark page @min 0 @max 1 @step 0.01 */
  glassDarkL = $state(0.82)

  /** OKLCH chroma of the crystal's tint, dark page @min 0 @max 0.4 @step 0.005 */
  glassDarkC = $state(0.04)

  /** Depth the crystal's tint builds over, dark page @min 0.1 @max 20 @step 0.1 */
  glassDarkDistance = $state(5)

  /** How far white petals take the head's colour, so the photographed shading survives @min 0 @max 1 @step 0.01 */
  petal = $state(0.78)

  /** Flower stems */
  stem = $state('#5c7a37')

  /** Leaves before their texture arrives */
  leaf = $state('#6f9142')
}

// ── Crystal ──
class Crystal extends StaticState {
  /** Index of refraction @min 1 @max 2.5 @step 0.01 */
  ior = $state(1.62)

  /** How far the colours split through the glass @min 0 @max 20 @step 0.1 */
  dispersion = $state(6)

  /** The depth light travels through the glass @min 0 @max 5 @step 0.05 */
  thickness = $state(1.3)

  /** Surface roughness of clear glass @min 0 @max 1 @step 0.005 */
  roughness = $state(0.03)

  /** The soap film on the faces @min 0 @max 1 @step 0.01 */
  iridescence = $state(0.5)

  /** How rough the frosted glass is @min 0 @max 1 @step 0.01 */
  frostRoughness = $state(0.45)

  /** How far up a crystal the frost at its base reaches, against its length @min 0 @max 1 @step 0.01 */
  frostReach = $state(0.35)

  /** How many faint growth lines run across the length @min 0 @max 200 @step 1 */
  growthLines = $state(46)

  /** How strong the growth lines are @min 0 @max 1 @step 0.01 */
  growthStrength = $state(0.22)

  /** How strongly the fracture planes show @min 0 @max 1 @step 0.01 */
  fractureOpacity = $state(0.16)

  /** Glint size in rig units @min 0 @max 1 @step 0.01 */
  glintSize = $state(0.16)

  /** How sharp the glints' flash is @min 1 @max 200 @step 1 */
  glintSharpness = $state(40)

  /** Glint strength, cream page @min 0 @max 3 @step 0.05 */
  glintLight = $state(0.9)

  /** Glint strength, dark page @min 0 @max 3 @step 0.05 */
  glintDark = $state(0.8)

  /** OKLCH lightness of the dark stars the glints become on cream @min 0 @max 1 @step 0.01 */
  glintInkL = $state(0.28)

  /** OKLCH chroma of the glints on cream @min 0 @max 0.4 @step 0.005 */
  glintInkC = $state(0.06)
}

// ── Backdrop ──
class Backdrop extends StaticState {
  /** How far the page colour is pushed toward each hue, cream page @min 0 @max 1 @step 0.01 */
  amountLight = $state(0.14)

  /** How far the page colour is pushed toward each hue, dark page @min 0 @max 1 @step 0.01 */
  amountDark = $state(0.22)

  /** How bright the hues are before the grade, cream page. Lower is deeper. @min 0 @max 3 @step 0.01 */
  depthLight = $state(0.85)

  /** How bright the hues are before the grade, dark page @min 0 @max 3 @step 0.01 */
  depthDark = $state(0.42)

  /** How fast the backdrop drifts @min 0 @max 0.5 @step 0.005 */
  speed = $state(0.04)

  /** Behind the article, how far toward its hues, cream page @min 0 @max 1 @step 0.01 */
  scrollAmountLight = $state(0.4)

  /** Behind the article, how far toward its hues, dark page @min 0 @max 1 @step 0.01 */
  scrollAmountDark = $state(0.6)

  /** Behind the article, how many times larger the shapes are @min 0.2 @max 6 @step 0.05 */
  scrollSpread = $state(2.2)

  /** Behind the article, how many times as fast it drifts @min 0 @max 2 @step 0.01 */
  scrollSlow = $state(0.4)

  /** Behind the article, how much of the scene's colour the print keeps, cream page @min 0 @max 1 @step 0.01 */
  scrollKeepLight = $state(0.95)

  /** Behind the article, how much of the scene's colour the print keeps, dark page @min 0 @max 1 @step 0.01 */
  scrollKeepDark = $state(1)

  /** Frames a second while only the backdrop draws @min 1 @max 60 @step 1 */
  scrollFps = $state(12)
}

// ── Glass ──
// The lenses drifting in the backdrop, behind the island
class Glass extends StaticState {
  /** How strongly the lenses bend the backdrop under them @min 0 @max 0.5 @step 0.001 */
  lens = $state(0.1)

  /** No spot is dragged further than this, in view heights @min 0 @max 0.3 @step 0.001 */
  maxBend = $state(0.06)

  /** How far the colours split at a lens edge @min 0 @max 1 @step 0.01 */
  fringe = $state(0.22)

  /** How much the rim darkens what is under it, cream page @min 0 @max 3 @step 0.01 */
  rimLight = $state(0.3)

  /** How much the rim brightens what is under it, dark page @min 0 @max 3 @step 0.01 */
  rimDark = $state(1.4)

  /** How much the body of a lens darkens the page, cream page @min 0 @max 1 @step 0.01 */
  bodyLight = $state(0.03)

  /** How much the body of a lens lifts the page, dark page @min 0 @max 1 @step 0.01 */
  bodyDark = $state(0.05)

  /** How much of the visit's colour the glass catches on a dark page @min 0 @max 1 @step 0.01 */
  edge = $state(0.06)

  /** Behind the article, how much of the glass is left @min 0 @max 1 @step 0.01 */
  scrollKeep = $state(0.45)

  /** The screen width the lens layout was drawn for @min 0.5 @max 3 @step 0.01 */
  layoutAspect = $state(1.6)

  /** How fast the lenses drift @min 0 @max 0.5 @step 0.005 */
  speed = $state(0.06)
}

// ── Flare ──
class Flare extends StaticState {
  /** Where the flare sits, in aspect units from the centre */
  at = $state({ x: 0.46, y: 0.3 })

  /** Flare strength, cream page @min 0 @max 3 @step 0.01 */
  strengthLight = $state(0.3)

  /** Flare strength, dark page @min 0 @max 3 @step 0.01 */
  strengthDark = $state(0.45)

  /** Where the second light sits, in aspect units from the centre */
  fillAt = $state({ x: -0.46, y: -0.3 })

  /** The second light's strength against the flare's @min 0 @max 3 @step 0.01 */
  fill = $state(0.7)

  /** OKLCH lightness of the second light, a shade of the visit's hue @min 0 @max 1 @step 0.01 */
  fillL = $state(0.82)

  /** OKLCH chroma of the second light @min 0 @max 0.4 @step 0.005 */
  fillC = $state(0.13)

  /** OKLCH lightness of the ink the flare prints with on cream @min 0 @max 1 @step 0.01 */
  inkL = $state(0.42)

  /** OKLCH chroma of the flare's ink on cream @min 0 @max 0.4 @step 0.005 */
  inkC = $state(0.1)
}

// ── Grade ──
class Grade extends StaticState {
  /** Contrast about the page's own brightness, cream page @min 0.2 @max 3 @step 0.01 */
  contrastLight = $state(1.12)

  /** Contrast about the page's own brightness, dark page @min 0.2 @max 3 @step 0.01 */
  contrastDark = $state(1.45)

  /** Saturation after the contrast, cream page @min 0 @max 3 @step 0.01 */
  saturationLight = $state(1.25)

  /** Saturation after the contrast, dark page @min 0 @max 3 @step 0.01 */
  saturationDark = $state(1.15)

  /** The brightness contrast turns about, in linear light, cream page @min 0 @max 8 @step 0.01 */
  pivotLight = $state(2.4)

  /** The brightness contrast turns about, in linear light, dark page @min 0 @max 8 @step 0.01 */
  pivotDark = $state(0.16)

  /** Film grain, cream page @min 0 @max 1 @step 0.005 */
  grainLight = $state(0.07)

  /** Film grain, dark page @min 0 @max 1 @step 0.005 */
  grainDark = $state(0.16)
}

// ── Bloom ──
class Bloom extends StaticState {
  /** Bloom strength, cream page @min 0 @max 3 @step 0.01 */
  strengthLight = $state(0)

  /** Bloom strength, dark page @min 0 @max 3 @step 0.01 */
  strengthDark = $state(0.12)

  /** Bloom radius, cream page @min 0 @max 1 @step 0.01 */
  radiusLight = $state(0.12)

  /** Bloom radius, dark page @min 0 @max 1 @step 0.01 */
  radiusDark = $state(0.12)

  /** Only what is this many times brighter than the page blooms, cream page @min 0 @max 10 @step 0.05 */
  aboveLight = $state(2.2)

  /** Only what is this many times brighter than the page blooms, dark page @min 0 @max 10 @step 0.05 */
  aboveDark = $state(2.2)

  /** Nothing below this blooms, whatever the page @min 0 @max 20 @step 0.1 */
  thresholdMin = $state(3.5)
}

// ── Print ──
class Print extends StaticState {
  /** Share of the picture the print replaces, cream page. 1 is all of it. @min 0 @max 1 @step 0.01 */
  mixLight = $state(1)

  /** Share of the picture the print replaces, dark page @min 0 @max 1 @step 0.01 */
  mixDark = $state(1)

  /** How far the pattern pushes a tone toward its neighbours, in palette steps @min 0 @max 4 @step 0.01 */
  spread = $state(1.15)

  /** Lifts or lowers the mid tones before they meet the palette, cream page @min 0.2 @max 3 @step 0.01 */
  gammaLight = $state(1.1)

  /** Lifts or lowers the mid tones before they meet the palette, dark page @min 0.2 @max 3 @step 0.01 */
  gammaDark = $state(0.72)

  /** How much of the scene's own colour is left in the print, cream page @min 0 @max 1 @step 0.01 */
  keepLight = $state(0.85)

  /** How much of the scene's own colour is left in the print, dark page @min 0 @max 1 @step 0.01 */
  keepDark = $state(0.9)
}

// ── Preview ──
class Preview extends StaticState {
  /** In the editor, draw the finished picture: composer, print and all. Off to move objects. */
  post = $state(false)
}

export const stage = new Stage()
export const lights = new Lights()
export const tints = new Tints()
export const crystal = new Crystal()
export const backdrop = new Backdrop()
export const glass = new Glass()
export const flare = new Flare()
export const grade = new Grade()
export const bloom = new Bloom()
export const print = new Print()
export const preview = new Preview()
