import type { BufferGeometry, Vector3Tuple } from 'three'
import type { Species } from '../dials'
import type { Island } from './island'
import { lerp } from '$/lib/client/math'
import { CatmullRomCurve3, CylinderGeometry, Matrix4, Quaternion, TubeGeometry, Vector3 } from 'three'
import {
  CENTRE_TILES,
  CRYSTAL_RADIUS,
  CRYSTAL_TAPER,
  LEAF_TILES,
  NECK,
  PETAL_TONES,
  RECEPTACLE,
  ROSETTE_LEAVES,
  SEED,
  SPECIES,
  STEM_LEAVES,
} from '../dials'
import { seeded } from '../random'
import { UP } from './space'

// Where every petal, centre, leaf and stem goes. The surfaces themselves
// are in petals.ts.
export function buildFlora(island: Island) {
  const { surface } = island

  const flowerRand = seeded(SEED + 3)
  const grow = (min: number, max: number) => min + flowerRand() * (max - min)

  // Hand placed heads, all reached by a stem from the mound: two inside the
  // crystal where the glass bends them, the rest round it at every side.
  // `open` scales the species' whorl angles, below 1 for a half open head.
  const HEADS: { at: Vector3Tuple, facing: Vector3Tuple, size: number, species: Species, open: number }[] = [
    { at: [0.15, 0.55, 0.1], facing: [0.2, 1, 0.35], size: 0.36, species: 'anemone', open: 1 },
    { at: [-0.25, -0.6, -0.1], facing: [-0.5, 0.8, 0.45], size: 0.3, species: 'tulip', open: 1 },
    { at: [-1.3, 0.35, 0.45], facing: [-0.8, 0.5, 0.45], size: 0.44, species: 'poppy', open: 1 },
    { at: [1.2, 1.0, 0.25], facing: [0.7, 0.75, 0.3], size: 0.4, species: 'daisy', open: 1 },
    { at: [0.35, 2.15, 0.15], facing: [0.15, 1, 0.25], size: 0.42, species: 'rose', open: 1 },
    { at: [1.4, -0.55, 0.55], facing: [0.9, 0.25, 0.45], size: 0.34, species: 'tulip', open: 1.2 },
    { at: [-1.15, -1.05, 0.7], facing: [-0.6, 0.35, 0.75], size: 0.32, species: 'daisy', open: 1 },
    { at: [0.25, -1.15, 1.15], facing: [0.15, 0.35, 1], size: 0.3, species: 'cosmos', open: 1 },
    { at: [-0.75, 1.55, -0.55], facing: [-0.5, 0.8, -0.4], size: 0.22, species: 'bud', open: 1 },
    { at: [0.95, 0.15, -0.9], facing: [0.6, 0.4, -0.7], size: 0.22, species: 'bud', open: 1 },
    { at: [-0.55, 0.95, 0.85], facing: [-0.3, 0.6, 0.8], size: 0.26, species: 'rose', open: 0.55 },
  ]

  interface Placed {
    matrix: Matrix4
    colour: number
  }

  const speciesNames = Object.keys(SPECIES) as Species[]
  const petalsBySpecies = new Map(speciesNames.map(name => [name, [] as Placed[]]))
  const centresByTile = new Map(CENTRE_TILES.map((_, i) => [i, [] as Placed[]]))
  const leavesByTile = new Map(LEAF_TILES.map((_, i) => [i, [] as Matrix4[]]))
  const stems: BufferGeometry[] = []
  const stemRoots: Vector3[] = []
  const X_AXIS = new Vector3(1, 0, 0)

  // How far a stem keeps off the crystal's axis at a given height, so it
  // winds round the glass instead of through it
  function clearance(y: number) {
    const taper = y > CRYSTAL_TAPER.from ? Math.max(CRYSTAL_TAPER.least, 1 - (y - CRYSTAL_TAPER.from) / CRYSTAL_TAPER.over) : 1

    return CRYSTAL_RADIUS * 1.18 * taper
  }

  // The swelling a head sits on: the stem widening into the base of the
  // petals. A petal's photograph starts a little way out from the centre, so
  // from the side or from behind there was air between the two. It goes in
  // with the stems, so it moves as they do.
  function receptacle(at: Vector3, facing: Vector3, size: number, thickness: number) {
    const height = size * RECEPTACLE.height
    const cup = new CylinderGeometry(size * RECEPTACLE.radius, thickness, height, 6, 1)

    return cup.applyMatrix4(new Matrix4().compose(
      at.clone().addScaledVector(facing, -height / 2),
      new Quaternion().setFromUnitVectors(UP, facing),
      new Vector3(1, 1, 1),
    ))
  }

  function leafAt(point: Vector3, direction: Vector3, length: number, tile: number) {
    const twist = new Quaternion().setFromAxisAngle(UP, grow(-0.8, 0.8))

    leavesByTile.get(tile)!.push(new Matrix4().compose(
      point,
      new Quaternion().setFromUnitVectors(UP, direction.normalize()).multiply(twist),
      new Vector3().setScalar(length),
    ))
  }

  HEADS.forEach((head, index) => {
    const at = new Vector3(...head.at)
    const facing = new Vector3(...head.facing).normalize()
    const towards = new Quaternion().setFromUnitVectors(UP, facing)
    const species = SPECIES[head.species]
    const colour = Math.floor(flowerRand() * PETAL_TONES.length)

    // Rings of petals round the facing axis, each ring turned against the
    // last, every petal jittered in angle, lean and length
    species.whorls.forEach((whorl, ring) => {
      const count = Math.round(grow(whorl.count[0], whorl.count[1] + 0.99))
      const offset = ring * 0.5 + grow(0, 1)

      for (let i = 0; i < count; i++) {
        const spin = new Quaternion().setFromAxisAngle(UP, ((i + offset) / count) * Math.PI * 2 + grow(-0.12, 0.12))
        const tilt = new Quaternion().setFromAxisAngle(X_AXIS, grow(whorl.open[0], whorl.open[1]) * head.open)
        const roll = new Quaternion().setFromAxisAngle(UP, grow(-0.15, 0.15))
        const length = head.size * whorl.length * grow(0.88, 1.12)

        petalsBySpecies.get(head.species)!.push({
          matrix: new Matrix4().compose(at, towards.clone().multiply(spin).multiply(tilt).multiply(roll), new Vector3().setScalar(length)),
          colour,
        })
      }
    })

    // The centre sits a touch proud of the petals, turned at random so two
    // of a kind do not match
    if (species.centre !== undefined && head.open > 0.7) {
      const turn = towards.clone().multiply(new Quaternion().setFromAxisAngle(UP, grow(0, Math.PI * 2)))

      centresByTile.get(species.centre)!.push({
        matrix: new Matrix4().compose(
          at.clone().addScaledVector(facing, head.size * 0.03),
          turn,
          new Vector3().setScalar(head.size * species.centreSize),
        ),
        colour,
      })
    }

    // Closed heads sit in a cup of green sepals
    if (species.sepals) {
      for (let i = 0; i < 4; i++) {
        const spin = new Quaternion().setFromAxisAngle(UP, (i / 4) * Math.PI * 2 + grow(-0.2, 0.2))
        const tilt = new Quaternion().setFromAxisAngle(X_AXIS, grow(0.45, 0.7))
        const sepal = towards.clone().multiply(spin).multiply(tilt)

        leavesByTile.get(LEAF_TILES.length - 1)!.push(new Matrix4().compose(at, sepal, new Vector3().setScalar(head.size * 0.6)))
      }
    }

    // The stem roots in the mound and winds up round the crystal to the head.
    // Heads inside the glass get a straighter stem through it.
    const inside = Math.hypot(at.x, at.z) < CRYSTAL_RADIUS * 0.8
    const headAngle = Math.atan2(at.z, at.x)
    const rootAngle = headAngle - (inside ? grow(-0.3, 0.3) : grow(0.6, 1.6))
    const rootRadius = inside ? grow(0.1, 0.35) : grow(0.65, 0.95)
    const root = new Vector3(Math.cos(rootAngle) * rootRadius, 0, Math.sin(rootAngle) * rootRadius)
    root.y = surface(root.x, root.z) - 0.02
    stemRoots.push(root)

    const points = [root]

    for (let k = 1; k < 6; k++) {
      const f = k / 6
      const y = lerp(root.y, at.y, f)
      const angle = lerp(rootAngle, headAngle, f)
      const reach = lerp(rootRadius, Math.hypot(at.x, at.z), f * f)
      const radius = inside ? reach : Math.max(reach, clearance(y))

      points.push(new Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius))
    }

    // However far round the crystal it wound to get here, the stem comes in
    // from behind the head, along the way the head faces. Without the neck it
    // arrived from the side and met the head at a point.
    points.push(at.clone().addScaledVector(facing, -head.size * NECK))
    points.push(at.clone().addScaledVector(facing, -0.02))

    const curve = new CatmullRomCurve3(points)
    const thickness = grow(0.016, 0.024)

    stems.push(new TubeGeometry(curve, 32, thickness, 4, false))
    stems.push(receptacle(at, facing, head.size, thickness))

    // Leaves partway up, pointing away from the crystal, a different kind on
    // each stem
    for (let i = 0; i < 2; i++) {
      const t = grow(0.15, 0.55)
      const point = curve.getPointAt(t)
      const out = new Vector3(point.x, 0, point.z).normalize()
      const direction = curve.getTangentAt(t).multiplyScalar(0.5).add(out)

      leafAt(point, direction, grow(0.26, 0.38), STEM_LEAVES[(index + i) % STEM_LEAVES.length])
    }
  })

  // A rosette of leaves at the foot, lying back on the moss
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + grow(-0.3, 0.3)
    const r = grow(0.55, 1.0)
    const point = new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)
    point.y = surface(point.x, point.z)

    leafAt(point, new Vector3(Math.cos(a), grow(0.25, 0.6), Math.sin(a)), grow(0.32, 0.48), ROSETTE_LEAVES[i % ROSETTE_LEAVES.length])
  }

  return {
    speciesNames,
    petalsBySpecies,
    centresByTile,
    leavesByTile,
    stems,
    stemRoots,
    leafAt,
    receptacle,
  }
}

export type Flora = ReturnType<typeof buildFlora>
