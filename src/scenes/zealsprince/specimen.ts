import type { BufferGeometry, Material } from 'three'
import type { Materials } from './materials'
import { CylinderGeometry, InstancedMesh, Matrix4, Mesh, Points, SphereGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CENTRE_TILES, LEAF_TILES, SEED, SPECIES } from './dials'
import { buildCrystals, createFacet } from './geometry/crystal'
import { buildFlora } from './geometry/flora'
import { buildGarden } from './geometry/garden'
import { buildGlints } from './geometry/glints'
import { buildGrass } from './geometry/grass'
import { buildIsland } from './geometry/island'
import { buildVines } from './geometry/vines'
import { seeded } from './random'

// Everything procedural, built once. The order matters: each random stream
// is drawn from in the same order every load, so the specimen comes out the
// same, and the garden draws its bevels from the stream the crystals left off.
//
// It is a few hundred milliseconds of work on a phone, so it hands the
// thread back between the heavy steps instead of holding the page for all of
// it. `breathe` is how: it resolves once the browser has had a turn.
export async function buildParts(breathe: () => Promise<void>) {
  const rand = seeded(SEED)
  const island = buildIsland()

  await breathe()

  const facet = createFacet(seeded(SEED + 5))
  const { crystals, fractureGeometry } = buildCrystals(island, facet, rand)

  await breathe()

  const flora = buildFlora(island)

  // Adds its stems and leaves to the flora
  buildVines(island, flora)

  await breathe()

  const grass = buildGrass(island, flora, crystals)

  await breathe()

  const garden = buildGarden(facet)
  const glints = buildGlints(crystals[0].geometry)

  return { island, crystals, fractureGeometry, flora, grass, garden, glints }
}

export type Parts = Awaited<ReturnType<typeof buildParts>>

export function instanced(geometry: BufferGeometry, material: Material, matrices: Matrix4[]) {
  const mesh = new InstancedMesh(geometry, material, matrices.length)

  matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
  mesh.instanceMatrix.needsUpdate = true
  mesh.frustumCulled = false

  return mesh
}

// The instanced and merged meshes that carry the procedural parts. Placed
// objects with fixed positions stay as tags in the component.
export function createMeshes(parts: Parts, materials: Materials) {
  const { flora, grass, island, garden } = parts

  // One instanced mesh per tile in use, each with its own copy of the
  // geometry carrying that tile's UVs
  const petalMeshes = flora.speciesNames
    .filter(name => flora.petalsBySpecies.get(name)!.length)
    .map((name) => {
      const species = SPECIES[name]
      const placed = flora.petalsBySpecies.get(name)!

      return { name, placed, mesh: instanced(flora.strip(species.petal, 3, species.bend), materials.petal, placed.map(p => p.matrix)) }
    })

  const centreMeshes = [...flora.centresByTile.entries()]
    .filter(([, placed]) => placed.length)
    .map(([tile, placed]) => ({ placed, mesh: instanced(flora.dome(CENTRE_TILES[tile]), materials.centre, placed.map(p => p.matrix)) }))

  const leafMeshes = [...flora.leavesByTile.entries()]
    .filter(([, matrices]) => matrices.length)
    .map(([tile, matrices]) => instanced(flora.strip(LEAF_TILES[tile], 3, flora.LEAF_BEND, 5, 2), materials.leaf, matrices))

  const stemGeometry = mergeGeometries(flora.stems)

  const capGeometry = new SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2)
  const mushroomStemGeometry = new CylinderGeometry(1, 1.2, 1, 6, 1).translate(0, 0.5, 0)
  const capMesh = instanced(capGeometry, materials.cap, grass.capMatrices)
  const mushroomStemMesh = instanced(mushroomStemGeometry, materials.mushroomStem, grass.mushroomStemMatrices)

  const grassMesh = new Mesh(grass.bladeGeometry, materials.grass)
  grassMesh.frustumCulled = false

  const pebbleMeshes = grass.pebbleShapes.map((shape, i) => instanced(shape, materials.rock, grass.pebbleMatrices[i]))
  const outcropMesh = new Mesh(grass.outcropGeometry, materials.rock)
  const rootMesh = new Mesh(island.rootGeometry, materials.root)

  const driftGeometry = flora.strip(SPECIES.anemone.petal, 3, SPECIES.anemone.bend)
  const driftMesh = instanced(driftGeometry, materials.drift, garden.drifting.map(() => new Matrix4()))

  const motePoints = new Points(garden.moteGeometry, materials.motes)
  motePoints.frustumCulled = false

  const geometries = [
    driftGeometry,
    ...petalMeshes.map(p => p.mesh.geometry),
    ...centreMeshes.map(c => c.mesh.geometry),
    ...leafMeshes.map(l => l.geometry),
    stemGeometry,
    grass.bladeGeometry,
    capGeometry,
    mushroomStemGeometry,
    grass.outcropGeometry,
    ...grass.pebbleShapes,
    island.rockGeometry,
    island.rootGeometry,
    parts.fractureGeometry,
    ...island.hangers.map(h => h.geometry),
    garden.moteGeometry,
    ...parts.crystals.map(c => c.geometry),
    ...garden.garden.map(p => p.geometry),
  ]

  const dispose = () => {
    geometries.forEach(geometry => geometry.dispose())
    parts.glints.dispose()
  }

  return {
    petalMeshes,
    centreMeshes,
    leafMeshes,
    stemGeometry,
    capMesh,
    mushroomStemMesh,
    grassMesh,
    pebbleMeshes,
    outcropMesh,
    rootMesh,
    driftMesh,
    motePoints,
    dispose,
  }
}

export type Meshes = ReturnType<typeof createMeshes>
