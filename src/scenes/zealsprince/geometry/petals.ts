import type { Tile } from '../dials'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { CENTRE_DOME, TILE_INSET } from '../dials'

// Petals, leaves and centres are modelled surfaces mapped to tiles of
// photographed sheets: the geometry gives the curve and the light, the
// photograph the veins, the blush and the outline, which alpha cuts out.

// Where a [column, row] tile of a grid lands in the texture, row 0 at the
// top of the image, trimmed by the inset so neighbours never bleed in
function tileUv(tile: Tile, grid: number, u: number, v: number): [number, number] {
  const span = 1 - 2 * TILE_INSET

  return [
    (tile[0] + TILE_INSET + u * span) / grid,
    (grid - 1 - tile[1] + TILE_INSET + v * span) / grid,
  ]
}

export interface Bend {
  /** Bends back along the length, radians over the whole strip */
  curl: number
  /** Hollows the middle across the width, toward the underside */
  cup: number
  /** Folds along the midrib, a V rather than a hollow */
  fold: number
  /** Turns the cross section about the spine by the tip, radians */
  twist: number
}

// A strip one unit long and one wide, so the square tile maps onto it
// without stretching. Its outline is a generous petal shape, so with no
// texture it still reads as a petal; with one the alpha cuts the real edge.
export function strip(tile: Tile, grid: number, bend: Bend, rows = 6, cols = 4): BufferGeometry {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let r = 0; r <= rows; r++) {
    const t = r / rows
    const half = 0.5 * Math.max(0.12, Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.02)) ** 0.45)
    const angle = bend.curl * t
    const spineY = bend.curl ? Math.sin(angle) / bend.curl : t
    const spineZ = bend.curl ? (1 - Math.cos(angle)) / bend.curl : 0
    const turn = bend.twist * t

    for (let c = 0; c <= cols; c++) {
      const u = (c / cols) * 2 - 1
      const x = u * half
      const sag = (bend.cup * (1 - u * u) + bend.fold * (1 - Math.abs(u))) * half

      // Twist the cross section, then lay it on the bent spine. The
      // spine's normal toward the underside is (0, -sin, cos).
      const across = x * Math.cos(turn) - sag * Math.sin(turn)
      const depth = x * Math.sin(turn) + sag * Math.cos(turn)

      positions.push(across, spineY - depth * Math.sin(angle), spineZ + depth * Math.cos(angle))
      uvs.push(...tileUv(tile, grid, 0.5 + x, t))
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c
      const b = a + cols + 1

      indices.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  return geometry
}

// A shallow dome seen from above, mapped flat from the top, so the centre
// photograph sits on it like a cap
export function dome(tile: Tile): BufferGeometry {
  const RINGS = 3
  const SEGMENTS = 12
  const positions: number[] = [0, CENTRE_DOME, 0]
  const uvs: number[] = [...tileUv(tile, 2, 0.5, 0.5)]
  const indices: number[] = []

  for (let r = 1; r <= RINGS; r++) {
    const radius = (r / RINGS) * 0.5

    for (let s = 0; s < SEGMENTS; s++) {
      const a = (s / SEGMENTS) * Math.PI * 2
      const x = Math.cos(a) * radius
      const z = Math.sin(a) * radius

      positions.push(x, CENTRE_DOME * (1 - 4 * radius * radius), z)
      uvs.push(...tileUv(tile, 2, 0.5 + x, 0.5 - z))
    }
  }

  for (let s = 0; s < SEGMENTS; s++)
    indices.push(0, 1 + ((s + 1) % SEGMENTS), 1 + s)

  for (let r = 1; r < RINGS; r++) {
    for (let s = 0; s < SEGMENTS; s++) {
      const a = 1 + (r - 1) * SEGMENTS + s
      const b = 1 + (r - 1) * SEGMENTS + ((s + 1) % SEGMENTS)

      indices.push(a, b, a + SEGMENTS, b, b + SEGMENTS, a + SEGMENTS)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  return geometry
}

export const LEAF_BEND: Bend = { curl: 0.8, cup: 0, fold: 0.35, twist: 0.15 }
