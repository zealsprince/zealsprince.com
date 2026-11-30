import { Color, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { GLOW_COUNT } from './dials'
import backdropFrag from './shaders/backdrop.frag.glsl'
import backdropVert from './shaders/backdrop.vert.glsl'

// One triangle pair pinned to the far plane. Opaque, so the crystal's
// refraction pass sees it and bends it. The veil is the same backdrop drawn
// over everything, fading off the specimen once its shaders are ready.
export function createBackdrop() {
  const material = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uAmount: { value: 0 },
      uSpread: { value: 1 },
      uBase: { value: new Color() },
      uHues: { value: Array.from({ length: GLOW_COUNT }, () => new Color()) },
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
