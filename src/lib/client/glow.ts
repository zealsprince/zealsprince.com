import type { Theme } from '$/lib/palettes'
import glowFragment from '$/shaders/glow.frag.glsl'
import glowVertex from '$/shaders/glow.vert.glsl'
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, NormalBlending, ShaderMaterial } from 'three'

/**
 * Soft point sprites in the scene colour, shared by the scenes that draw
 * lights or particles. Sizes are world units (see glow.vert.glsl).
 */
export function createGlowMaterial(color: string, fog = 0): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: glowVertex,
    fragmentShader: glowFragment,
    uniforms: {
      uColor: { value: new Color(color) },
      uScale: { value: 1 },
      uMaxSize: { value: 256 },
      uFog: { value: fog },
    },
    transparent: true,
    depthWrite: false,
  })
}

/**
 * Pixel scale for the vertex shader. Point sizes are in device pixels, so the
 * renderer's pixel ratio is part of it.
 */
export function updateGlowScale(material: ShaderMaterial, heightPx: number, pixelRatio: number, fov: number) {
  const scale = (heightPx * pixelRatio) / (2 * Math.tan((fov * Math.PI) / 360))

  material.uniforms.uScale.value = scale
  material.uniforms.uMaxSize.value = heightPx * pixelRatio * 0.5
}

/**
 * Additive glow reads as light on a dark page and vanishes on a light one,
 * where a plain blend of the colour is what shows.
 */
export function updateGlowBlending(material: ShaderMaterial, theme: Theme) {
  material.blending = theme === 'dark' ? AdditiveBlending : NormalBlending
}

/** Geometry with the three attributes the glow shader reads. */
export function createGlowGeometry(count: number): BufferGeometry {
  const geometry = new BufferGeometry()

  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(count * 3), 3))
  geometry.setAttribute('aSize', new Float32BufferAttribute(new Float32Array(count), 1))
  geometry.setAttribute('aAlpha', new Float32BufferAttribute(new Float32Array(count), 1))

  return geometry
}
