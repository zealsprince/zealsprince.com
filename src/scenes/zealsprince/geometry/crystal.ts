import type { Vector3Tuple } from 'three'
import type { Random } from '../random'
import type { Island } from './island'
import { lerp } from '$/lib/client/math'
import { BufferAttribute, BufferGeometry, Euler, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  BEVEL,
  BEVEL_JITTER,
  CLUSTER_COUNT,
  CRYSTAL_HEIGHT,
  CRYSTAL_RADIUS,
  FRACTURES,
  FROST_FACES,
  UNDER_CRYSTALS,
} from '../dials'
import { UP } from './space'

// A double terminated point: a ring of uneven sides, a long top, a short
// bottom, each point knocked a little off true. The hull of those points
// gives the facets, so no two come out the same.
export function crystal(height: number, radius: number, lean: number, random: Random): BufferGeometry {
  const between = (min: number, max: number) => min + random() * (max - min)
  const sides = 6 + Math.floor(random() * 2)
  const angles = Array.from({ length: sides }, (_, i) => (i / sides) * Math.PI * 2 + between(-0.22, 0.22))

  // Height and girth of each ring, as fractions of the crystal
  const rings = [
    { y: -0.36, r: 0.62 },
    { y: -0.24, r: 0.96 },
    { y: 0.1, r: 1 },
    { y: 0.26, r: 0.9 },
  ]

  const points: Vector3[] = []

  for (const ring of rings) {
    for (const angle of angles) {
      const a = angle + between(-0.06, 0.06)
      const r = radius * ring.r * between(0.88, 1.08)
      const y = height * (ring.y + between(-0.025, 0.025))

      points.push(new Vector3(Math.cos(a) * r + y * lean, y, Math.sin(a) * r))
    }
  }

  // A chisel tip rather than a needle: three points near the top, off axis
  const tip = new Vector3(radius * between(0.1, 0.25), height * 0.5, radius * between(-0.15, 0.15))

  for (let i = 0; i < 3; i++) {
    const a = between(0, Math.PI * 2)

    points.push(new Vector3(
      tip.x + tip.y * lean + Math.cos(a) * radius * 0.12,
      tip.y - between(0, 0.08) * height,
      tip.z + Math.sin(a) * radius * 0.12,
    ))
  }

  points.push(new Vector3(radius * between(-0.2, 0.1) - height * 0.46 * lean, -height * 0.46, radius * between(-0.1, 0.1)))

  return new ConvexGeometry(points)
}

// Shading data baked onto each hull: barycentric corners, the normals of
// the faces across each edge and the bevel width in barycentric units, so
// the fragment shader can round every edge off; plus how far along the
// crystal a point is and which faces are frosted.
export function createFacet(surfaceRand: Random) {
  return function facet(geometry: BufferGeometry, radius: number, frosty: boolean): BufferGeometry {
    const position = geometry.getAttribute('position')
    const normal = geometry.getAttribute('normal')
    const count = position.count
    const key = (i: number) => `${position.getX(i).toFixed(4)},${position.getY(i).toFixed(4)},${position.getZ(i).toFixed(4)}`

    // Which triangles share each edge
    const edges = new Map<string, number[]>()
    const edgeKey = (t: number, e: number) => [key(t * 3 + ((e + 1) % 3)), key(t * 3 + ((e + 2) % 3))].sort().join('|')

    for (let t = 0; t < count / 3; t++) {
      for (let e = 0; e < 3; e++) {
        const k = edgeKey(t, e)
        edges.set(k, [...(edges.get(k) ?? []), t])
      }
    }

    geometry.computeBoundingBox()

    const low = geometry.boundingBox!.min.y
    const span = geometry.boundingBox!.max.y - low || 1

    const bary = new Float32Array(count * 3)
    const bevel = new Float32Array(count * 3)
    const across = [0, 1, 2].map(() => new Float32Array(count * 3))
    const along = new Float32Array(count)
    const frost = new Float32Array(count)

    const a = new Vector3()
    const b = new Vector3()
    const c = new Vector3()

    for (let t = 0; t < count / 3; t++) {
      a.fromBufferAttribute(position, t * 3)
      b.fromBufferAttribute(position, t * 3 + 1)
      c.fromBufferAttribute(position, t * 3 + 2)

      const corners = [a, b, c]
      const area = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).length() / 2
      const faceFrost = frosty && surfaceRand() < FROST_FACES ? lerp(0.35, 1, surfaceRand()) : 0

      for (let e = 0; e < 3; e++) {
        // The edge opposite corner e, and the face on its other side
        const length = corners[(e + 1) % 3].distanceTo(corners[(e + 2) % 3]) || 1
        const height = (2 * area) / length || 1
        const width = BEVEL * radius * (1 + (surfaceRand() * 2 - 1) * BEVEL_JITTER)
        const other = (edges.get(edgeKey(t, e)) ?? []).find(o => o !== t) ?? t

        for (let v = 0; v < 3; v++) {
          const i = t * 3 + v

          bevel[i * 3 + e] = Math.min(0.45, width / height)
          across[e][i * 3] = normal.getX(other * 3)
          across[e][i * 3 + 1] = normal.getY(other * 3)
          across[e][i * 3 + 2] = normal.getZ(other * 3)
        }
      }

      for (let v = 0; v < 3; v++) {
        const i = t * 3 + v

        bary[i * 3 + v] = 1
        along[i] = (position.getY(i) - low) / span
        frost[i] = faceFrost
      }
    }

    geometry.setAttribute('aBary', new BufferAttribute(bary, 3))
    geometry.setAttribute('aBevel', new BufferAttribute(bevel, 3))
    across.forEach((values, e) => geometry.setAttribute(`aAcross${e}`, new BufferAttribute(values, 3)))
    geometry.setAttribute('aAlong', new BufferAttribute(along, 1))
    geometry.setAttribute('aFrost', new BufferAttribute(frost, 1))

    return geometry
  }
}

export type Facet = ReturnType<typeof createFacet>

export interface Crystal {
  geometry: BufferGeometry
  position: Vector3Tuple
  rotation: Vector3Tuple
}

// The main point, two hand placed beside it, a few more round the foot
// leaning out at their own angles, each sunk into the rock, a couple
// growing down out of the root, and fracture planes inside the main one
export function buildCrystals(island: Island, facet: Facet, rand: Random) {
  const { ground, groundRand, surface, tierCentres, tierRadii } = island
  const crystals: Crystal[] = [
    { geometry: facet(crystal(CRYSTAL_HEIGHT, CRYSTAL_RADIUS, 0.06, rand), CRYSTAL_RADIUS, true), position: [0, 0, 0], rotation: [0.05, 0.4, -0.1] },
    { geometry: facet(crystal(1.7, 0.42, 0.1, rand), 0.42, true), position: [-0.95, -1.35, 0.35], rotation: [0.2, 1.1, 0.55] },
    { geometry: facet(crystal(1.25, 0.32, -0.08, rand), 0.32, true), position: [0.9, -1.5, -0.15], rotation: [-0.15, 2.2, -0.62] },
  ]

  for (let i = 0; i < CLUSTER_COUNT; i++) {
    const a = (i / CLUSTER_COUNT) * Math.PI * 2 + ground(-0.4, 0.4) + 0.7
    const r = ground(0.55, 1.0)
    const height = ground(0.55, 1.3)
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    const out = new Vector3(x, 0, z).normalize()
    const lean = new Quaternion().setFromAxisAngle(new Vector3().crossVectors(UP, out).normalize(), ground(0.25, 0.7))
    const rotation = new Euler().setFromQuaternion(lean.multiply(new Quaternion().setFromAxisAngle(UP, ground(0, Math.PI))))

    const radius = height * ground(0.18, 0.26)

    crystals.push({
      geometry: facet(crystal(height, radius, ground(-0.1, 0.1), groundRand), radius, true),
      position: [x, surface(x, z) + height * 0.22, z],
      rotation: [rotation.x, rotation.y, rotation.z],
    })
  }

  // A couple growing down out of the root, base sunk into the rock
  for (let i = 0; i < UNDER_CRYSTALS; i++) {
    const k = 1 + i
    const a = ground(0, Math.PI * 2)
    const height = ground(0.55, 0.85)
    const radius = height * ground(0.18, 0.24)
    const centre = tierCentres[k]
    const reach = tierRadii[k] * 0.6

    crystals.push({
      geometry: facet(crystal(height, radius, ground(-0.1, 0.1), groundRand), radius, true),
      position: [centre.x + Math.cos(a) * reach, centre.y - height * 0.3, centre.z + Math.sin(a) * reach],
      rotation: [Math.PI + ground(-0.35, 0.35), ground(0, Math.PI), ground(-0.35, 0.35)],
    })
  }

  // Fracture planes inside the main crystal: thin uneven quads at odd angles
  function fractures(): BufferGeometry {
    const pieces = Array.from({ length: FRACTURES }, () => {
      const w = ground(0.3, 0.5) * CRYSTAL_RADIUS
      const h = ground(0.2, 0.35) * CRYSTAL_HEIGHT
      const corners = [[-w, -h], [w, -h * ground(0.6, 1)], [w * ground(0.5, 1), h], [-w * ground(0.6, 1), h * ground(0.7, 1)]]
      const plane = new BufferGeometry()

      plane.setAttribute('position', new Float32BufferAttribute(corners.flatMap(([x, y]) => [x, y, 0]), 3))
      plane.setIndex([0, 1, 2, 0, 2, 3])
      plane.computeVertexNormals()
      plane.applyMatrix4(new Matrix4().compose(
        new Vector3(ground(-0.25, 0.25), ground(-0.6, 0.9), ground(-0.25, 0.25)).multiplyScalar(CRYSTAL_RADIUS),
        new Quaternion().setFromEuler(new Euler(ground(-1, 1), ground(0, Math.PI), ground(-0.6, 0.6))),
        new Vector3(1, 1, 1),
      ))

      return plane
    })

    return mergeGeometries(pieces)
  }

  const fractureGeometry = fractures()

  return { crystals, fractureGeometry }
}
