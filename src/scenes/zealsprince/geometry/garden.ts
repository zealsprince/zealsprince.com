import type { InstancedMesh, Mesh, ShaderMaterial } from 'three'
import type { Facet } from './crystal'
import { BufferAttribute, BufferGeometry, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import {
  DRIFT_FALL,
  DRIFT_PETALS,
  GARDEN,
  GARDEN_SPIN,
  HANGER_DRIFT,
  MOTE_COUNT,
  MOTE_SIZE,
  PETAL_TONES,
  SEED,
} from '../dials'
import { seeded } from '../random'
import { crystal } from './crystal'

// Glass pieces round the specimen in three layers, loose petals and dust
export function buildGarden(facet: Facet) {
  const gardenRand = seeded(SEED + 4)
  const scatter = (min: number, max: number) => min + gardenRand() * (max - min)

  interface Piece {
    geometry: BufferGeometry
    layer: GardenLayer
    position: Vector3
    tilt: Euler
    spin: number
  }

  const garden: Piece[] = []

  function place(layer: GardenLayer, at: Vector3, height: number) {
    garden.push({
      geometry: (() => {
        const radius = height * scatter(0.18, 0.3)

        return facet(crystal(height, radius, scatter(-0.1, 0.1), gardenRand), radius, false)
      })(),
      layer,
      position: at,
      tilt: new Euler(scatter(-0.9, 0.9), scatter(0, Math.PI), scatter(-0.9, 0.9)),
      spin: scatter(-1, 1) * GARDEN_SPIN,
    })
  }

  for (let i = 0; i < GARDEN.far.count; i++) {
    const side = i % 2 ? 1 : -1

    place('far', new Vector3(side * scatter(2.6, 5.5), scatter(-2.8, 2.8), scatter(...GARDEN.far.z)), scatter(...GARDEN.far.size))
  }

  for (const [x, y, z] of GARDEN.mid.clusters) {
    for (let i = 0; i < GARDEN.mid.each; i++)
      place('mid', new Vector3(x + scatter(-0.35, 0.35), y + scatter(-0.3, 0.3), z + scatter(-0.3, 0.3)), scatter(0.5, 1))
  }

  for (const [x, y, z, height] of GARDEN.near.pieces)
    place('near', new Vector3(x, y, z), height)

  // Loose petals, tumbling slowly down and wrapping round to the top
  const drifting = Array.from({ length: DRIFT_PETALS }, () => ({
    x: scatter(-4.2, 4.2),
    y: scatter(-3, 3),
    z: scatter(-3, 2.5),
    fall: scatter(...DRIFT_FALL),
    spin: new Vector3(scatter(-0.4, 0.4), scatter(-0.4, 0.4), scatter(-0.4, 0.4)),
    phase: scatter(0, Math.PI * 2),
    size: scatter(0.14, 0.24),
    colour: Math.floor(gardenRand() * PETAL_TONES.length),
  }))

  // Dust, soft round points worked out per pixel, premultiplied so they
  // darken on cream and lighten on dark
  const motes = Array.from({ length: MOTE_COUNT }, () => ({
    x: scatter(-4.5, 4.5),
    y: scatter(-3, 3),
    z: scatter(-6, 3),
    phase: scatter(0, Math.PI * 2),
    speed: scatter(0.1, 0.3),
  }))

  const moteGeometry = new BufferGeometry()
  moteGeometry.setAttribute('position', new BufferAttribute(new Float32Array(MOTE_COUNT * 3), 3))

  return { garden, drifting, motes, moteGeometry }
}

export type GardenLayer = 'far' | 'mid' | 'near'
export type Garden = ReturnType<typeof buildGarden>

interface Animated {
  hangers: { speed: number, phase: number }[]
  hangerMeshes: (Mesh | undefined)[]
  garden: Garden['garden']
  gardenMeshes: (Mesh | undefined)[]
  drifting: Garden['drifting']
  driftMesh: InstancedMesh
  motes: Garden['motes']
  moteGeometry: BufferGeometry
  moteMaterial: ShaderMaterial
}

// Reused every frame, so the animation allocates nothing
const driftMatrix = new Matrix4()
const driftTurn = new Quaternion()
const driftEuler = new Euler()
const driftAt = new Vector3()
const driftScale = new Vector3()

export function animateGarden(parts: Animated, time: number, fit: number) {
  const { hangers, hangerMeshes, garden, gardenMeshes, drifting, driftMesh, motes, moteGeometry, moteMaterial } = parts

  hangers.forEach((hanger, i) => {
    const mesh = hangerMeshes[i]

    mesh?.position.set(
      Math.sin(time * hanger.speed + hanger.phase) * HANGER_DRIFT * 0.5,
      Math.sin(time * hanger.speed * 0.7 + hanger.phase * 2) * HANGER_DRIFT,
      Math.cos(time * hanger.speed + hanger.phase) * HANGER_DRIFT * 0.5,
    )
  })

  garden.forEach((piece, i) => {
    const mesh = gardenMeshes[i]
    if (!mesh)
      return

    mesh.position.copy(piece.position)
    mesh.rotation.set(piece.tilt.x, piece.tilt.y + time * piece.spin, piece.tilt.z)
  })

  drifting.forEach((petal, i) => {
    const y = ((petal.y - time * petal.fall + 3) % 6 + 6) % 6 - 3

    driftAt.set(petal.x + Math.sin(time * 0.3 + petal.phase) * 0.3, y, petal.z)
    driftEuler.set(petal.phase + time * petal.spin.x, petal.phase + time * petal.spin.y, time * petal.spin.z)
    driftTurn.setFromEuler(driftEuler)
    driftScale.setScalar(petal.size)
    driftMesh.setMatrixAt(i, driftMatrix.compose(driftAt, driftTurn, driftScale))
  })

  driftMesh.instanceMatrix.needsUpdate = true

  const position = moteGeometry.getAttribute('position') as BufferAttribute

  motes.forEach((mote, i) => {
    position.setXYZ(
      i,
      mote.x + Math.sin(time * mote.speed + mote.phase) * 0.25,
      mote.y + Math.cos(time * mote.speed * 0.8 + mote.phase) * 0.2,
      mote.z,
    )
  })

  position.needsUpdate = true
  moteMaterial.uniforms.uSize.value = MOTE_SIZE * fit
}
