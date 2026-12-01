import { SEED } from '../dials'
import { seeded } from '../random'
import { buildCrystals, createFacet } from './crystal'
import { buildFlora } from './flora'
import { buildGarden } from './garden'
import { buildGrass } from './grass'
import { buildIsland } from './island'
import { buildVines } from './vines'

// Everything procedural, built once. The order matters: each random stream
// is drawn from in the same order every load, so the specimen comes out the
// same, and the garden draws its bevels from the stream the crystals left off.
//
// Nothing here touches the page, so it runs in a worker where the browser
// has one to give. On the main thread it is a few hundred milliseconds, and
// `breathe` is called between the heavy steps to hand the thread back.
export async function buildGeometry(breathe: () => Promise<void>) {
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

  // What the scene reads. The rest was scaffolding for the build: surface
  // samplers, random streams, the hulls the rim was cut from.
  return {
    island: {
      CROWN_BASE: island.CROWN_BASE,
      RIM_Y: island.RIM_Y,
      TIP_Y: island.TIP_Y,
      notches: island.notches,
      rockGeometry: island.rockGeometry,
      rootGeometry: island.rootGeometry,
      hangers: island.hangers,
    },
    crystals,
    fractureGeometry,
    flora: {
      speciesNames: flora.speciesNames,
      petalsBySpecies: flora.petalsBySpecies,
      centresByTile: flora.centresByTile,
      leavesByTile: flora.leavesByTile,
      stems: flora.stems,
    },
    grass,
    garden,
  }
}

export type Geometry = Awaited<ReturnType<typeof buildGeometry>>
