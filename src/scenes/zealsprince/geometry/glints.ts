import type { Theme } from '$/lib/palettes'
import type { BufferGeometry, Mesh, PerspectiveCamera, Texture } from 'three'
import { tone } from '$/kits/me/accent.svelte'
import { AdditiveBlending, CanvasTexture, NormalBlending, Sprite, SpriteMaterial, Vector3 } from 'three'
import {
  GLINT_COUNT,
  SEED,
} from '../dials'
import { seeded } from '../random'

// Small stars on the main crystal's corners
export function buildGlints(geometry: BufferGeometry) {
  // A four pointed star painted on a canvas, nothing shipped
  function paint(draw: (g: CanvasRenderingContext2D, n: number) => void, n = 64): Texture {
    const canvas = document.createElement('canvas')
    canvas.width = n
    canvas.height = n

    draw(canvas.getContext('2d')!, n)

    return new CanvasTexture(canvas)
  }

  const star = paint((g, n) => {
    g.translate(n / 2, n / 2)

    for (let i = 0; i < 4; i++) {
      const gradient = g.createLinearGradient(0, 0, n / 2, 0)

      gradient.addColorStop(0, 'rgba(255,255,255,1)')
      gradient.addColorStop(1, 'rgba(255,255,255,0)')

      g.fillStyle = gradient
      g.beginPath()
      g.moveTo(0, -n * 0.02)
      g.lineTo(n / 2, 0)
      g.lineTo(0, n * 0.02)
      g.fill()
      g.rotate(Math.PI / 2)
    }
  })

  // The main crystal's hull corners, a few of them at random. A separate
  // random stream, so the crystal's own cut never moves.
  const glintRand = seeded(SEED + 1)

  function corners(geometry: BufferGeometry, count: number) {
    geometry.computeBoundingSphere()

    const centre = geometry.boundingSphere!.center
    const position = geometry.getAttribute('position')
    const seen = new Set<string>()
    const all: Vector3[] = []

    for (let i = 0; i < position.count; i++) {
      const point = new Vector3().fromBufferAttribute(position, i)
      const key = point.toArray().map(n => n.toFixed(3)).join()

      if (!seen.has(key)) {
        seen.add(key)
        all.push(point)
      }
    }

    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(glintRand() * (i + 1))
      ;[all[i], all[j]] = [all[j], all[i]]
    }

    return all.slice(0, count).map((point) => {
      const sprite = new Sprite(new SpriteMaterial({
        map: star,
        blending: AdditiveBlending,
        depthTest: false,
        depthWrite: false,
        transparent: true,
      }))

      sprite.renderOrder = 10

      return { point, normal: point.clone().sub(centre).normalize(), sprite, phase: glintRand() * Math.PI * 2 }
    })
  }

  const glints = corners(geometry, GLINT_COUNT)

  for (const glint of glints)
    glint.sprite.visible = false

  const dispose = () => {
    star.dispose()

    for (const glint of glints)
      glint.sprite.material.dispose()
  }

  return { glints, dispose }
}

interface GlintDials {
  glintSize: number
  glintSharpness: number
  glintLight: number
  glintDark: number
  glintInkL: number
  glintInkC: number
}

export type Glint = ReturnType<typeof buildGlints>['glints'][number]

const corner = new Vector3()
const facing = new Vector3()
const half = new Vector3()
const keyLight = new Vector3()

// On cream the glints are small dark stars instead of light ones
export function tuneGlints(glints: Glint[], mode: Theme, dials: GlintDials) {
  const light = mode === 'light'

  for (const glint of glints) {
    glint.sprite.material.blending = light ? NormalBlending : AdditiveBlending
    glint.sprite.material.color.set(light ? tone(dials.glintInkL, dials.glintInkC) : '#ffffff')
    glint.sprite.material.needsUpdate = true
  }
}

export function placeGlints(glints: Glint[], mesh: Mesh, camera: PerspectiveCamera, fit: number, time: number, mode: Theme, reduced: boolean, dials: GlintDials, key: { x: number, y: number, z: number }) {
  mesh.updateWorldMatrix(true, false)
  keyLight.set(key.x, key.y, key.z).normalize()

  for (const glint of glints) {
    corner.copy(glint.point).applyMatrix4(mesh.matrixWorld)
    facing.copy(glint.normal).transformDirection(mesh.matrixWorld)

    // Blinn: the corner flashes when its normal sits between the key light
    // and the eye
    half.copy(camera.position).sub(corner).normalize().add(keyLight).normalize()

    const flash = Math.max(0, facing.dot(half)) ** dials.glintSharpness
    const twinkle = reduced ? 1 : 0.75 + 0.25 * Math.sin(time * 2.3 + glint.phase)

    glint.sprite.position.copy(corner)
    glint.sprite.scale.setScalar(dials.glintSize * fit * (0.6 + 0.4 * flash))
    glint.sprite.material.opacity = flash * twinkle * (mode === 'light' ? dials.glintLight : dials.glintDark)
    glint.sprite.material.rotation = glint.phase
    glint.sprite.visible = flash > 0.02
  }
}
