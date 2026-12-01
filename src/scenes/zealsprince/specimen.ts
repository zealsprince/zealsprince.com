import type { BufferGeometry, Material } from 'three'
import type { Geometry } from './geometry/build'
import type { Materials } from './materials'
import { CylinderGeometry, InstancedMesh, Matrix4, Mesh, Points, SphereGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CENTRE_TILES, LEAF_TILES, SPECIES } from './dials'
import { buildGlints } from './geometry/glints'
import { dome, LEAF_BEND, strip } from './geometry/petals'

// The geometry, wherever it was built, with the parts that need the page:
// the glints paint their star on a canvas.
export function finishParts(geometry: Geometry) {
  return { ...geometry, glints: buildGlints(geometry.crystals[0].geometry) }
}

export type Parts = ReturnType<typeof finishParts>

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

      return { name, placed, mesh: instanced(strip(species.petal, 3, species.bend), materials.petal, placed.map(p => p.matrix)) }
    })

  const centreMeshes = [...flora.centresByTile.entries()]
    .filter(([, placed]) => placed.length)
    .map(([tile, placed]) => ({ placed, mesh: instanced(dome(CENTRE_TILES[tile]), materials.centre, placed.map(p => p.matrix)) }))

  const leafMeshes = [...flora.leavesByTile.entries()]
    .filter(([, matrices]) => matrices.length)
    .map(([tile, matrices]) => instanced(strip(LEAF_TILES[tile], 3, LEAF_BEND, 5, 2), materials.leaf, matrices))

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

  const driftGeometry = strip(SPECIES.anemone.petal, 3, SPECIES.anemone.bend)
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
