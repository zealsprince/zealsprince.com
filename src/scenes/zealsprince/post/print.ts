import type { Theme } from '$/lib/palettes'
import type { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { tone } from '$/kits/me/accent.svelte'
import { Vector2, Vector3 } from 'three'
import { onScreen } from '../colour'
import { byTheme, print } from '../controls.svelte'
import { DITHER_INKS } from '../dials'
import passVert from '../shaders/pass.vert.glsl'
import printFrag from '../shaders/print.frag.glsl'

const INKS = DITHER_INKS.dark.length

// Runs after the tone map, so it works in the colours the screen shows
export const printShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new Vector2(1, 1) },
    uPixel: { value: 1 },
    uSpread: { value: 1 },
    uGamma: { value: 1 },
    uKeep: { value: 0 },
    uMix: { value: 1 },
    uInks: { value: Array.from({ length: INKS }, () => new Vector3()) },
  },
  defines: { INKS },
  vertexShader: passVert,
  fragmentShader: printFrag,
}

export function tunePrint(pass: ShaderPass, mode: Theme, background: string) {
  DITHER_INKS[mode].forEach((ink, i) => {
    onScreen(ink === 'page' ? background : tone(ink.l, ink.c, ink.shift ?? 0), pass.uniforms.uInks.value[i])
  })

  pass.uniforms.uSpread.value = print.spread
  pass.uniforms.uGamma.value = byTheme(mode, print.gammaLight, print.gammaDark)
  pass.uniforms.uKeep.value = byTheme(mode, print.keepLight, print.keepDark)
  pass.uniforms.uMix.value = byTheme(mode, print.mixLight, print.mixDark)
}
