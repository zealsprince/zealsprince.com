import type { Theme } from '$/lib/palettes'
import type { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { accent, tone } from '$/kits/me/accent.svelte'
import { Color, Vector2, Vector3 } from 'three'
import { byTheme, flare, glass, grade } from '../controls.svelte'
import glassFrag from '../shaders/glass.frag.glsl'
import passVert from '../shaders/pass.vert.glsl'

// Runs on the finished frame. The lenses are a height field, soft blobs and
// one ribbon drifting about: its slope bends the picture underneath. The
// flare and the grade ride along. Values come from the controls, see tuneGlass.
export const glassShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uLens: { value: 0 },
    uFringe: { value: 0 },
    uRim: { value: 0 },
    uGrain: { value: 0 },
    uMid: { value: 1 },
    uContrast: { value: 1 },
    uSaturation: { value: 1 },
    uFlareAt: { value: new Vector2() },
    uFlare: { value: 0 },
    uFill: { value: new Vector3() },
    uFillColour: { value: new Vector3(1, 1, 1) },
    uHueTurn: { value: 0 },
    uInvert: { value: 0 },
    uInk: { value: new Vector3(1, 1, 1) },
    uMaxBend: { value: 0 },
    uClear: { value: new Vector2() },
    uClearRadius: { value: 0 },
    uClearBand: { value: 0 },
    uLayout: { value: 1 },
  },
  vertexShader: passVert,
  fragmentShader: glassFrag,
}

export function tuneGlass(pass: ShaderPass, mode: Theme) {
  pass.uniforms.uLens.value = glass.lens
  pass.uniforms.uFringe.value = glass.fringe
  pass.uniforms.uMaxBend.value = glass.maxBend
  pass.uniforms.uClearBand.value = glass.clearBand
  pass.uniforms.uLayout.value = glass.layoutAspect
  pass.uniforms.uRim.value = byTheme(mode, glass.rimLight, glass.rimDark)
  pass.uniforms.uGrain.value = byTheme(mode, grade.grainLight, grade.grainDark)
  pass.uniforms.uMid.value = byTheme(mode, grade.pivotLight, grade.pivotDark)
  pass.uniforms.uContrast.value = byTheme(mode, grade.contrastLight, grade.contrastDark)
  pass.uniforms.uSaturation.value = byTheme(mode, grade.saturationLight, grade.saturationDark)
  pass.uniforms.uFlare.value = byTheme(mode, flare.strengthLight, flare.strengthDark)
  pass.uniforms.uFlareAt.value.set(flare.at.x, flare.at.y)
  pass.uniforms.uInvert.value = mode === 'light' ? 1 : 0

  // The second light, a bright shade of the visit's hue, and the same hue
  // as a turn of the spectrum the ghosts take their colours from
  const fill = new Color(tone(flare.fillL, flare.fillC))
  pass.uniforms.uFill.value.set(flare.fillAt.x, flare.fillAt.y, flare.fill)
  pass.uniforms.uFillColour.value.set(fill.r, fill.g, fill.b)
  pass.uniforms.uHueTurn.value = accent.hue / 360

  // The ink the flare prints with on cream, a deep shade of the visit's hue
  const ink = new Color(tone(flare.inkL, flare.inkC))
  pass.uniforms.uInk.value.set(ink.r, ink.g, ink.b)
}
