import type { Texture, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three'
import type { GardenLayer } from './geometry/garden'
import type { Island } from './geometry/island'
import { Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
import { crystal, lights, tints } from './controls.svelte'
import {
  CONTACT,
  CRYSTAL_RADIUS,
  CRYSTAL_TAPER,
  CUTOUT,
  FLUTTER,
  GARDEN,
  GARDEN_FACE,
  GRASS_BASE,
  GRASS_CLEAR,
  GRASS_GLOW,
  GRASS_LOOK,
  GRASS_ROUNDING,
  GRASS_TIP,
  GRASS_TURN,
  HANG,
  ISLAND,
  LEAF_GLOW,
  LEAF_UNDERSIDE,
  LEAN,
  MOSS_COVER,
  MOSS_SPILL,
  MOTE_SIZE,
  MUSHROOMS,
  NOTCH_SPILL,
  PETAL_BUMP,
  PETAL_FLUTTER,
  PETAL_GLOW,
  PETAL_UNDERSIDE,
  ROCK_TEXTURE_SCALE,
  ROOTS,
  SEED_HEAD,
  SEED_STALKS,
  STRATA,
  TIP_FADE,
  TURF_DEPTH,
  WIND,
} from './dials'
import bevelFrag from './shaders/bevel.frag.glsl'
import bevelParsFrag from './shaders/bevel.pars.frag.glsl'
import bevelParsVert from './shaders/bevel.pars.vert.glsl'
import bevelVert from './shaders/bevel.vert.glsl'
import frostFrag from './shaders/frost.frag.glsl'
import frostParsFrag from './shaders/frost.pars.frag.glsl'
import frostParsVert from './shaders/frost.pars.vert.glsl'
import frostVert from './shaders/frost.vert.glsl'
import gardenFrag from './shaders/garden.frag.glsl'
import gardenParsFrag from './shaders/garden.pars.frag.glsl'
import grassColourFrag from './shaders/grass.colour.frag.glsl'
import grassEmissiveFrag from './shaders/grass.emissive.frag.glsl'
import grassParsFrag from './shaders/grass.pars.frag.glsl'
import grassParsVert from './shaders/grass.pars.vert.glsl'
import grassPositionVert from './shaders/grass.position.vert.glsl'
import grassVert from './shaders/grass.vert.glsl'
import motesFrag from './shaders/motes.frag.glsl'
import motesVert from './shaders/motes.vert.glsl'
import rockColourFrag from './shaders/rock.colour.frag.glsl'
import rockEmissiveFrag from './shaders/rock.emissive.frag.glsl'
import rockParsFrag from './shaders/rock.pars.frag.glsl'
import rockParsVert from './shaders/rock.pars.vert.glsl'
import rockVert from './shaders/rock.vert.glsl'
import swayParsVert from './shaders/sway.pars.vert.glsl'
import swayVert from './shaders/sway.vert.glsl'
import thinColourFrag from './shaders/thin.colour.frag.glsl'
import thinEmissiveFrag from './shaders/thin.emissive.frag.glsl'
import thinParsFrag from './shaders/thin.pars.frag.glsl'

// ── Hooks ──
// A hook adds declarations to the top of three's shader and code after (or
// in place of) one of its chunks. Each hooked material also gets its own
// program cache key: three keys programs by the hook function's source, and
// these hooks all share `patch`, so without a key two different hooks would
// share one compiled program.
type Edit = [chunk: string, code: string, replace?: boolean]

interface Hook {
  vertexHead?: string
  vertex?: Edit[]
  fragmentHead?: string
  fragment?: Edit[]
}

function edit(source: string, edits: Edit[] = []) {
  return edits.reduce((text, [chunk, code, replace]) => {
    const anchor = `#include <${chunk}>`

    return text.replace(anchor, replace ? code : `${anchor}\n${code}`)
  }, source)
}

function patch(shader: WebGLProgramParametersWithUniforms, hook: Hook) {
  shader.vertexShader = edit(`${hook.vertexHead ?? ''}\n${shader.vertexShader}`, hook.vertex)
  shader.fragmentShader = edit(`${hook.fragmentHead ?? ''}\n${shader.fragmentShader}`, hook.fragment)
}

// Rounds every edge of a hull off in the shading normal
const BEVEL: Hook = {
  vertexHead: bevelParsVert,
  vertex: [['begin_vertex', bevelVert]],
  fragmentHead: bevelParsFrag,
  fragment: [['normal_fragment_maps', bevelFrag]],
}

const FROST: Hook = {
  vertexHead: frostParsVert,
  vertex: [['begin_vertex', frostVert]],
  fragmentHead: frostParsFrag,
  fragment: [['roughnessmap_fragment', frostFrag]],
}

const THIN: Hook = {
  fragmentHead: thinParsFrag,
  fragment: [['color_fragment', thinColourFrag], ['emissivemap_fragment', thinEmissiveFrag]],
}

// Swings what hangs below the rim, leans what stands above it, and flutters
// the free end of a leaf or a petal
const SWAY: Hook = {
  vertexHead: swayParsVert,
  vertex: [['begin_vertex', swayVert]],
}

const GRASS: Hook = {
  vertexHead: grassParsVert,
  vertex: [['beginnormal_vertex', grassVert, true], ['begin_vertex', grassPositionVert, true]],
  fragmentHead: grassParsFrag,
  fragment: [['color_fragment', grassColourFrag], ['emissivemap_fragment', grassEmissiveFrag]],
}

const ROCK: Hook = {
  vertexHead: rockParsVert,
  vertex: [['begin_vertex', rockVert]],
  fragmentHead: rockParsFrag,
  fragment: [['color_fragment', rockColourFrag], ['emissivemap_fragment', rockEmissiveFrag]],
}

const GARDEN_GLASS: Hook = {
  fragmentHead: gardenParsFrag,
  fragment: [['opaque_fragment', gardenFrag]],
}

function hooked<M extends MeshStandardMaterial>(material: M, key: string, apply: (shader: WebGLProgramParametersWithUniforms) => void) {
  material.onBeforeCompile = apply
  material.customProgramCacheKey = () => `zealsprince-${key}`

  return material
}

// ── Materials ──
export function createMaterials(island: Pick<Island, 'CROWN_BASE' | 'RIM_Y' | 'TIP_Y' | 'notches'>) {
  const { CROWN_BASE, RIM_Y, TIP_Y, notches } = island

  // The key light in view space, shared by every thin surface so it can
  // glow when lit from behind
  const keyView = { value: new Vector3() }

  // Frost at the base and on a few faces, faint growth lines across the
  // length, all as roughness, so the transmission blurs where the glass is
  // rough and stays sharp where it is clear
  // Live crystal values start from the controls and follow them, see
  // applyMaterials
  const frost = {
    uFrostRoughness: { value: crystal.frostRoughness },
    uFrostReach: { value: crystal.frostReach },
    uLines: { value: crystal.growthLines },
    uLineStrength: { value: crystal.growthStrength },
  }

  const glass = hooked(new MeshPhysicalMaterial({
    color: 0xFFFFFF,
    metalness: 0,
    roughness: crystal.roughness,
    transmission: 1,
    ior: crystal.ior,
    thickness: crystal.thickness,
    dispersion: crystal.dispersion,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    iridescence: crystal.iridescence,
    iridescenceIOR: 1.3,
    specularIntensity: 1,
  }), 'glass', (shader) => {
    patch(shader, BEVEL)
    Object.assign(shader.uniforms, frost)
    patch(shader, FROST)
  })

  // Faint, a little iridescent, drawn over the crystal from inside it. Not
  // depth tested, since the crystal's own front face would hide them.
  const fracture = new MeshPhysicalMaterial({
    color: 0xFFFFFF,
    metalness: 0,
    roughness: 0.15,
    iridescence: 1,
    iridescenceIOR: 1.3,
    transparent: true,
    opacity: crystal.fractureOpacity,
    side: DoubleSide,
    depthTest: false,
    depthWrite: false,
  })

  const root = new MeshStandardMaterial({ color: ROOTS.colour, roughness: 0.85 })

  // The air and the island's own turning, shared by everything that moves
  // with them: the grass, the leaves and the vines. The frame loop writes the
  // time and the three turning terms.
  const wind = {
    uWindTime: { value: 0 },
    uWindStrength: { value: WIND.strength },
    uWaveA: { value: new Vector4(...WIND.waves[0]) },
    uWaveB: { value: new Vector4(...WIND.waves[1]) },
    uGust: { value: new Vector3(WIND.gust.period, WIND.gust.strength, WIND.gust.width) },
    uSpin: { value: 0 },
    uPull: { value: new Vector2() },
    uFlare: { value: 0 },
  }

  const sway = {
    ...wind,
    uRimY: { value: RIM_Y },
    uHang: { value: new Vector4(HANG.wind, HANG.lag, HANG.turn, HANG.max) },
    uFlutter: { value: new Vector2(FLUTTER.reach, FLUTTER.speed) },
    uLean: { value: new Vector4(LEAN.wind, LEAN.lag, LEAN.turn, LEAN.max) },
    uGlass: { value: new Vector4(CRYSTAL_RADIUS, CRYSTAL_TAPER.from, CRYSTAL_TAPER.over, CRYSTAL_TAPER.least) },
  }

  const petalFlutter = { value: new Vector2(PETAL_FLUTTER.reach, PETAL_FLUTTER.speed) }

  // Thin surfaces: the back face takes a shade of its own, and light from
  // behind comes through a little, the way a petal glows against the sun.
  // Both as uniforms, so materials with different values share one program.
  // One that moves with the air says how its free end flutters.
  const thin = (material: MeshStandardMaterial, back: number, glow: number, flutter?: { value: Vector2 }) => hooked(material, flutter ? 'thin-sway' : 'thin', (shader) => {
    shader.uniforms.uBack = { value: back }
    shader.uniforms.uGlow = { value: glow }
    shader.uniforms.uKeyView = keyView

    patch(shader, THIN)

    if (flutter) {
      Object.assign(shader.uniforms, sway, { uFlutter: flutter })
      patch(shader, SWAY)
    }
  })

  // Cut out by the photograph's alpha, written to depth, and antialiased by
  // alpha to coverage on the multisampled target
  const cutout = {
    alphaTest: CUTOUT,
    alphaToCoverage: true,
    side: DoubleSide,
  }

  const petal = thin(new MeshStandardMaterial({ ...cutout, roughness: 0.6, bumpScale: PETAL_BUMP }), PETAL_UNDERSIDE, PETAL_GLOW, petalFlutter)
  const centre = thin(new MeshStandardMaterial({ ...cutout, roughness: 0.75, bumpScale: PETAL_BUMP }), 0.8, 0, petalFlutter)
  const leaf = thin(new MeshStandardMaterial({ ...cutout, color: tints.leaf, roughness: 0.5, bumpScale: PETAL_BUMP }), LEAF_UNDERSIDE, LEAF_GLOW, sway.uFlutter)

  // The loose petals drift in the rig's space, out in the air round the
  // island, so they take none of what moves the growth on it
  const drift = thin(new MeshStandardMaterial({ ...cutout, roughness: 0.6, bumpScale: PETAL_BUMP }), PETAL_UNDERSIDE, PETAL_GLOW)
  const stem = hooked(new MeshStandardMaterial({ color: tints.stem, roughness: 0.6 }), 'stem', (shader) => {
    Object.assign(shader.uniforms, sway)
    patch(shader, SWAY)
  })

  // The rock is a convex hull with no sensible UVs, so its texture is laid
  // on from three sides by the face's own normal, and the moss comes in on
  // faces that look up, strongest on the crown
  const rockUniforms = {
    uRock: { value: null as Texture | null },
    uMoss: { value: null as Texture | null },
    uTextured: { value: 0 },
    uScale: { value: ROCK_TEXTURE_SCALE },
    uCover: { value: MOSS_COVER },
    uCrown: { value: new Vector2(CROWN_BASE, ISLAND.top - 0.15) },
    uSpill: { value: new Vector2(CROWN_BASE - MOSS_SPILL, CROWN_BASE + 0.15) },
    uTurf: { value: new Vector2(RIM_Y, TURF_DEPTH) },
    uNotchAngles: { value: new Vector4(...[0, 1, 2, 3].map(i => notches[i]?.angle ?? 99)) },
    uNotchSpill: { value: NOTCH_SPILL },
    uStrata: { value: new Vector3(STRATA.spacing, STRATA.contrast, STRATA.depth) },
    uFoot: { value: new Vector4(GRASS_CLEAR.crystal * 0.8, GRASS_CLEAR.short, CONTACT.foot * 0.8, CONTACT.rim * 0.7) },
    uTip: { value: new Vector2(TIP_Y, TIP_Y + TIP_FADE) },
    uUnder: { value: lights.undersideDark },
    uBounce: { value: 0 },
    uBounceColour: { value: new Color() },
  }

  // Blades bent and blown in the vertex shader: a quadratic spine from root
  // to tip leaning over, the lean pushed by the wind and the island's
  // turning, which the curve's t squared weight keeps off the root. Normals
  // tilt across the width so a flat strip shades as if it were round. A
  // blade reads its colour off the same moss the rock above wears.
  const blades = {
    uRounding: { value: GRASS_ROUNDING },
    uGrassBase: { value: new Color(GRASS_BASE) },
    uGrassTip: { value: new Color(GRASS_TIP) },
    uGrassLook: { value: new Vector3(GRASS_LOOK.lift, GRASS_LOOK.warm, GRASS_LOOK.blur) },
    uGrassGlow: { value: GRASS_GLOW },
    uTurn: { value: new Vector2(GRASS_TURN.amount, GRASS_TURN.max) },
    uHead: { value: new Vector2(...SEED_STALKS.head) },
    uSeedHead: { value: new Color(SEED_HEAD) },
    uOverhang: { value: CONTACT.overhang },
  }

  const grass = hooked(new MeshStandardMaterial({ roughness: 0.75, side: DoubleSide }), 'grass', (shader) => {
    Object.assign(shader.uniforms, wind, blades)
    shader.uniforms.uKeyView = keyView
    shader.uniforms.uMoss = rockUniforms.uMoss
    shader.uniforms.uTextured = rockUniforms.uTextured
    shader.uniforms.uScale = rockUniforms.uScale

    patch(shader, GRASS)
  })

  const rock = hooked(new MeshStandardMaterial({ color: ISLAND.colour, roughness: 0.85, metalness: 0.1, vertexColors: true }), 'rock', (shader) => {
    Object.assign(shader.uniforms, rockUniforms)

    patch(shader, ROCK)
  })

  // Mushrooms: a lit cap over a pale stem, both plain lit materials, so the
  // key light gives each a bright top and a shaded side
  const cap = new MeshStandardMaterial({ color: MUSHROOMS.cap, roughness: 0.7, side: DoubleSide })
  const mushroomStem = new MeshStandardMaterial({ color: MUSHROOMS.stem, roughness: 0.8 })

  // Glass by its edge: a physical surface whose alpha rises toward the rim,
  // so face on it is nearly clear and at a grazing angle it is solid glint
  const gardenGlass = (opacity: number) => hooked(new MeshPhysicalMaterial({
    color: 0xFFFFFF,
    metalness: 0,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    iridescence: 0.35,
    envMapIntensity: 1.6,
    transparent: true,
    depthWrite: false,
    opacity,
  }), 'garden', (shader) => {
    patch(shader, BEVEL)

    shader.uniforms.uFace = { value: GARDEN_FACE }

    patch(shader, GARDEN_GLASS)
  })

  const garden: Record<GardenLayer, MeshPhysicalMaterial> = {
    far: gardenGlass(GARDEN.far.opacity),
    mid: gardenGlass(GARDEN.mid.opacity),
    near: gardenGlass(GARDEN.near.opacity),
  }

  // Dust, soft round points worked out per pixel, premultiplied so they
  // darken on cream and lighten on dark
  const motes = new ShaderMaterial({
    uniforms: {
      uPixels: { value: 1 },
      uSize: { value: MOTE_SIZE },
      uColour: { value: new Color() },
      uOpacity: { value: 0 },
    },
    vertexShader: motesVert,
    fragmentShader: motesFrag,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
  })

  const all = [glass, fracture, root, petal, drift, centre, leaf, stem, grass, rock, cap, mushroomStem, ...Object.values(garden), motes]

  return {
    keyView,
    frost,
    glass,
    fracture,
    root,
    petal,
    drift,
    centre,
    leaf,
    stem,
    wind,
    grass,
    rockUniforms,
    rock,
    cap,
    mushroomStem,
    garden,
    motes,
    dispose: () => all.forEach(material => material.dispose()),
  }
}

export type Materials = ReturnType<typeof createMaterials>

export interface Textures {
  petals?: Texture
  leaves?: Texture
  centres?: Texture
  rock?: Texture
  moss?: Texture
}

// Put what loaded on the materials. Runs before the precompile, since a map
// changes the shader and would otherwise recompile on first sight.
export function dressMaterials(materials: Materials, textures: Textures, renderer: WebGLRenderer) {
  const lay = (material: MeshStandardMaterial, texture: Texture | undefined) => {
    if (!texture)
      return

    material.map = texture
    material.bumpMap = texture
    material.color.set(0xFFFFFF)
    material.needsUpdate = true
  }

  lay(materials.petal, textures.petals)
  lay(materials.drift, textures.petals)
  lay(materials.leaf, textures.leaves)
  lay(materials.centre, textures.centres)

  if (textures.rock && textures.moss) {
    materials.rockUniforms.uRock.value = textures.rock
    materials.rockUniforms.uMoss.value = textures.moss
    materials.rockUniforms.uTextured.value = 1
    materials.rock.color.set(0xFFFFFF)
  }

  for (const texture of Object.values(textures)) {
    if (texture)
      renderer.initTexture(texture)
  }
}
