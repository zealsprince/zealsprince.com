import type { Theme } from '$/lib/palettes'
import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from 'three'
import { byTheme, glass } from './controls.svelte'
import { GLOW_COUNT } from './dials'
import backdropFrag from './shaders/backdrop.frag.glsl'
import backdropVert from './shaders/backdrop.vert.glsl'

// One triangle pair pinned to the far plane: the washes of colour, and the
// glass lenses drifting in front of them. Opaque, so the crystal's refraction
// pass sees it and bends it. The veil is the same backdrop drawn over
// everything, fading off the specimen once its shaders are ready.
export function createBackdrop() {
  const material = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uFrame: { value: new Vector2(1, 0.5) },
      uAmount: { value: 0 },
      uSpread: { value: 1 },
      uBase: { value: new Color() },
      uHues: { value: Array.from({ length: GLOW_COUNT }, () => new Color()) },
      uLensTime: { value: 0 },
      uLayout: { value: 1 },
      uGlass: { value: 1 },
      uLens: { value: 0 },
      uMaxBend: { value: 0 },
      uFringe: { value: 0 },
      uRim: { value: 0 },
      uBody: { value: 0 },
      uEdge: { value: new Color() },
      uInvert: { value: 0 },
    },
    defines: { HUES: GLOW_COUNT },
    vertexShader: backdropVert,
    fragmentShader: backdropFrag,
    depthTest: false,
    depthWrite: false,
  })

  // Shares the backdrop's uniform objects, so it follows its time and colours
  const veilMaterial = new ShaderMaterial({
    uniforms: { ...material.uniforms, uVeil: { value: 1 } },
    defines: { HUES: GLOW_COUNT, VEIL: '' },
    vertexShader: backdropVert,
    fragmentShader: backdropFrag,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })

  const geometry = new PlaneGeometry(2, 2)

  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = -100

  const veil = new Mesh(geometry, veilMaterial)
  veil.frustumCulled = false
  veil.renderOrder = 100
  veil.visible = false

  const dispose = () => {
    geometry.dispose()
    material.dispose()
    veilMaterial.dispose()
  }

  return { material, veilMaterial, mesh, veil, dispose }
}

export type Backdrop = ReturnType<typeof createBackdrop>

// The lenses, from the controls. `light` is the brightest of the visit's
// hues as the backdrop holds it, which is what the glass catches on a dark
// page. On cream it darkens instead and adds nothing.
export function tuneLenses(backdrop: Backdrop, mode: Theme, light: Color) {
  const uniforms = backdrop.material.uniforms

  uniforms.uLens.value = glass.lens
  uniforms.uMaxBend.value = glass.maxBend
  uniforms.uFringe.value = glass.fringe
  uniforms.uLayout.value = glass.layoutAspect
  uniforms.uRim.value = byTheme(mode, glass.rimLight, glass.rimDark)
  uniforms.uBody.value = byTheme(mode, glass.bodyLight, glass.bodyDark)
  uniforms.uInvert.value = mode === 'light' ? 1 : 0
  uniforms.uEdge.value.copy(light).multiplyScalar(mode === 'light' ? 0 : glass.edge)
}
