import type { Flora } from './flora'
import type { Island } from './island'
import { lerp } from '$/lib/client/math'
import { CatmullRomCurve3, Matrix4, Quaternion, TubeGeometry, Vector3 } from 'three'
import { HANGER_DRIFT, SEED, VINE_LEAVES, VINES } from '../dials'
import { seeded } from '../random'
import { UP } from './space'

// Vines rooted in the turf that creep over the crown's edge and hang down
// the side, a stem with leaves either side of it. Their stems and leaves go
// into the flora's own lists, so they draw with everything else that grows.
export function buildVines(island: Island, flora: Flora) {
  const { lip, wall, surface, spills, hangers, RIM_Y, CROWN_BASE } = island

  const vineRand = seeded(SEED + 7)
  const trail = (min: number, max: number) => min + vineRand() * (max - min)

  const STEP = 0.08
  const DOWN = new Vector3(0, -1, 0)

  // The loose stones drift, so a vine stops short of where one could reach
  const stones = hangers.map((hanger) => {
    hanger.geometry.computeBoundingSphere()

    const { center, radius } = hanger.geometry.boundingSphere!

    return { center, radius: radius + HANGER_DRIFT + VINES.clear }
  })

  const angles = [
    ...spills.flatMap(spill => Array.from({ length: VINES.each }, () => ({ angle: spill + trail(-VINES.spread, VINES.spread), scale: 1 }))),
    ...Array.from({ length: VINES.loose }, () => ({ angle: trail(0, Math.PI * 2), scale: 0.6 })),
  ]

  angles.forEach(({ angle, scale }, index) => {
    const out = new Vector3(Math.cos(angle), 0, Math.sin(angle))
    const side = new Vector3(-out.z, 0, out.x)
    const edge = lip(angle)
    const length = trail(...VINES.length) * scale
    const tile = VINE_LEAVES[index % VINE_LEAVES.length]

    const start = out.clone().multiplyScalar(edge * trail(0.82, 0.9))
    start.y = surface(start.x, start.z) + 0.01

    const points = [start, out.clone().multiplyScalar(edge + VINES.clear * 0.5).setY(RIM_Y + 0.04)]

    // Straight down from the edge, as a hanging thing goes, and pushed out
    // by any rock that sticks out further on the way. The crown never
    // reaches past its own edge, so the asking starts under it: the rays
    // are most of what a vine costs to build.
    let reach = edge

    for (let drop = STEP; drop <= length; drop += STEP) {
      const y = RIM_Y - drop

      if (y < CROWN_BASE)
        reach = Math.max(reach, wall(angle, y))

      const point = out.clone().multiplyScalar(reach + VINES.clear).setY(y).addScaledVector(side, trail(-0.02, 0.02))

      if (stones.some(stone => stone.center.distanceTo(point) < stone.radius))
        break

      points.push(point)
    }

    if (points.length < 4)
      return

    const curve = new CatmullRomCurve3(points)

    flora.stems.push(new TubeGeometry(curve, points.length * 3, trail(0.006, 0.009), 3, false))

    const count = Math.floor(curve.getLength() / VINES.spacing)

    for (let i = 1; i <= count; i++) {
      const along = i / count
      const at = curve.getPointAt(along)
      const turn = (i % 2 ? 1 : -1) * trail(0.5, 1.1)

      // Up and out while it is still on the crown, down once it is over
      const hanging = Math.hypot(at.x, at.z) >= edge
      const direction = (hanging ? DOWN.clone().addScaledVector(out, trail(0.3, 0.7)) : out.clone().addScaledVector(UP, trail(0.3, 0.6)))
        .addScaledVector(side, turn)
        .normalize()

      // The leaf's underside is its +z, and it curls that way toward the
      // tip. Turned outward, the curl lifts the tip off the rock instead of
      // into it, and the paler side is the one that shows under the rim.
      const facing = out.clone().addScaledVector(direction, -out.dot(direction)).normalize()
      const across = new Vector3().crossVectors(direction, facing)
      const roll = new Quaternion().setFromAxisAngle(UP, trail(-0.7, 0.7))
      const turned = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across, direction, facing)).multiply(roll)
      const size = lerp(VINES.leaf[0], VINES.leaf[1], along) * trail(0.8, 1.2)

      flora.leavesByTile.get(tile)!.push(new Matrix4().compose(at, turned, new Vector3().setScalar(size)))
    }
  })
}
