import type { Palette, Theme } from '$/lib/palettes'
import type { Scene } from 'three'
import type { Backdrop } from './backdrop'
import type { Materials } from './materials'
import type { Post } from './post/composer'
import type { Meshes, Parts } from './specimen'
import { tone } from '$/kits/me/accent.svelte'
import { Color } from 'three'
import { tuneLenses } from './backdrop'
import { untoneMap } from './colour'
import { backdrop as backdropDials, byTheme, crystal, lights, tints } from './controls.svelte'
import { GLOW_COUNT, GLOW_TONES, MOTE, PETAL_TONES } from './dials'
import { tuneGlints } from './geometry/glints'
import { tuneBloom } from './post/composer'
import { tuneGrade } from './post/grade'
import { tunePrint } from './post/print'

// What the theme resolves to, read by the frame loop
export function createLook(mode: Theme) {
  return {
    mode,
    background: new Color(),
    hues: Array.from({ length: GLOW_COUNT }, () => new Color()),
  }
}

export type Look = ReturnType<typeof createLook>

interface Painted {
  scene: Scene
  look: Look
  parts: Parts
  meshes: Meshes
  materials: Materials
  backdrop: Backdrop
  post?: Post
  editor: boolean
}

// Every colour that follows the theme and the visit's accent. tone() reads
// the accent, so a reactive caller reruns this when the stage picks a hue.
export function applyTheme(mode: Theme, palette: Palette, highlight: string, painted: Painted) {
  const { scene, look, parts, meshes, materials, backdrop, post, editor } = painted

  // The composer tone maps the background with everything else, so it is
  // fed the colour that comes out as the page. The editor draws without it.
  const background = untoneMap(new Color(palette.background))

  scene.background = editor ? new Color(palette.background) : background
  scene.environmentIntensity = byTheme(mode, lights.environmentLight, lights.environmentDark)

  // The glass takes a wash of the visit's colour the deeper light goes
  materials.glass.attenuationColor.set(tone(byTheme(mode, tints.glassLightL, tints.glassDarkL), byTheme(mode, tints.glassLightC, tints.glassDarkC)))
  materials.glass.attenuationDistance = byTheme(mode, tints.glassLightDistance, tints.glassDarkDistance)

  // Petal colours, one per flower, from the visit's hue
  const colour = new Color()
  const petalHexes = PETAL_TONES.map(entry => (typeof entry === 'string' ? entry : tone(entry.l, entry.c, entry.shift)))
  const hue = (index: number) => colour.set(petalHexes[index])

  // White petals take the head's colour, mixed toward white so the
  // photographed shading survives
  const white = new Color(1, 1, 1)
  const tint = (index: number) => white.clone().lerp(hue(index), tints.petal)

  for (const { placed, mesh } of meshes.petalMeshes) {
    placed.forEach((petal, i) => mesh.setColorAt(i, tint(petal.colour)))

    if (mesh.instanceColor)
      mesh.instanceColor.needsUpdate = true
  }

  parts.garden.drifting.forEach((petal, i) => meshes.driftMesh.setColorAt(i, tint(petal.colour)))

  if (meshes.driftMesh.instanceColor)
    meshes.driftMesh.instanceColor.needsUpdate = true

  materials.rockUniforms.uBounceColour.value.set(highlight)
  materials.rockUniforms.uBounce.value = byTheme(mode, lights.bounceLight, lights.bounceDark)
  materials.motes.uniforms.uColour.value.set(MOTE[mode].colour)
  materials.motes.uniforms.uOpacity.value = MOTE[mode].opacity

  look.mode = mode
  look.background.copy(background)
  GLOW_TONES[mode].forEach((entry, i) => look.hues[i].set(tone(entry.l, entry.c, entry.shift)))

  // The backdrop in this page's colours, run backwards through the tone map
  // so it lands on the palette
  backdrop.material.uniforms.uBase.value.copy(background)
  look.hues.forEach((h, i) => backdrop.material.uniforms.uHues.value[i].copy(untoneMap(h)).multiplyScalar(byTheme(mode, backdropDials.depthLight, backdropDials.depthDark)))

  tuneLenses(backdrop, mode, backdrop.material.uniforms.uHues.value[0])

  if (post)
    tunePost(post, look, palette)

  tuneGlints(parts.glints.glints, mode, crystal)
}

export function tunePost(post: Post, look: Look, palette: Palette) {
  tuneGrade(post.grade, look.mode)
  tunePrint(post.print, look.mode, palette.background)
  tuneBloom(post.bloom, look.mode, look.background)
}

// The material values that are not per theme. Reading the controls inside a
// reactive caller makes a Studio edit land without a reload.
export function applyMaterials(materials: Materials) {
  const glass = materials.glass

  glass.ior = crystal.ior
  glass.dispersion = crystal.dispersion
  glass.thickness = crystal.thickness
  glass.roughness = crystal.roughness
  glass.iridescence = crystal.iridescence

  materials.frost.uFrostRoughness.value = crystal.frostRoughness
  materials.frost.uFrostReach.value = crystal.frostReach
  materials.frost.uLines.value = crystal.growthLines
  materials.frost.uLineStrength.value = crystal.growthStrength
  materials.fracture.opacity = crystal.fractureOpacity

  materials.stem.color.set(tints.stem)

  // A textured leaf is white under its photograph, only the fallback is tinted
  if (!materials.leaf.map)
    materials.leaf.color.set(tints.leaf)

  materials.rockUniforms.uUnder.value = lights.undersideDark
}
