// The zealsprince scene's build dials, read once when the scene is made:
// counts, seeds, sizes and assets, grouped by what gets tuned together. The
// live dials, the ones Studio can change while it runs, are classes in
// controls.svelte.ts. The few live ones left here are tables Studio's
// controls cannot show, or not yet controls.

// ── Crystal ──

// Build: read once when the scene is made

// Same crystal on every load. Change the seed for a different cut.
export const SEED = 1715

// The main crystal: its height and girth in rig units
export const CRYSTAL_HEIGHT = 3.6
export const CRYSTAL_RADIUS = 0.95

// How the main crystal narrows to its point, as the stems read it to keep
// clear and the wind to stay out of the glass: full width up to `from`,
// then down to `least` of it over the next `over` units
export const CRYSTAL_TAPER = { from: 0.9, over: 1.1, least: 0.25 }

// Smaller crystals round the foot, on top of the two hand placed ones
export const CLUSTER_COUNT = 5

// Crystals growing down out of the underside
export const UNDER_CRYSTALS = 2

// Edge bevel as a share of each crystal's radius, jittered per edge by
// BEVEL_JITTER either way. The bevel is in the shading normal: no extra
// geometry, every edge rounds off over that width and catches a highlight.
export const BEVEL = 0.045
export const BEVEL_JITTER = 0.5

// The share of faces frosted all over
export const FROST_FACES = 0.18

// Thin fracture planes inside the main crystal
export const FRACTURES = 3

// How many corners of the main crystal carry a glint
export const GLINT_COUNT = 7

// ── Island ──

// Live, not a control yet

// How much of the crown the moss covers
export const MOSS_COVER = 0.85

// The rock and moss textures repeat this many times per rig unit
export const ROCK_TEXTURE_SCALE = 0.9

// How far moss spills down over the rim
export const MOSS_SPILL = 0.5

// How far down the wall the turf carries on after it turns over the edge,
// at its deepest
export const TURF_DEPTH = 0.16

// Moss running further down the side in the notches
export const NOTCH_SPILL = 0.55

// Rock strata in the side wall under the rim: band spacing, how much the
// shade varies band to band, and how far down they run
export const STRATA = { spacing: 0.07, contrast: 0.35, depth: 0.7 }

// The lowest stretch of the root dissolves into the backdrop over this
// length, a dithered cut so it stays in the opaque pass
export const TIP_FADE = 0.9

// How far the hanging stones drift, in rig units
export const HANGER_DRIFT = 0.035

// Build: read once when the scene is made

// The floating island the crystal grows out of, in rig units. `top` is the
// y of its crown under the crystal's foot, `crown` how thick the crown is
// at the rim, `depth` how far the root of rock hangs below that, `tiers`
// the stacked masses it is built from and `twist` how far each one turns.
export const ISLAND = {
  radius: 1.7,
  top: -1.55,
  crown: 0.45,
  depth: 1.85,
  tiers: 5,
  twist: 0.55,
  colour: '#2b2621',
}

// Jutting ledges and notches round the rim: count, how far out or in
// against the radius, and how wide in radians
export const RIM_LEDGES = { count: 3, reach: 0.22, width: 0.22 }
export const RIM_NOTCHES = { count: 2, depth: 0.2, width: 0.16 }

// Thin slabs sticking out of the side wall, at these depths below the rim
export const LEDGE_BANDS = [0.12, 0.3]

// Loose stones and shards hanging below and beside the island
export const HANGERS = 4

// Roots out of the underside and over the rim
export const ROOTS = { under: 5, rim: 3, colour: '#3e3022' }

// How many patches of moss and trailing strands spill over the rim
export const MOSS_PATCHES = 4

// The tileable rock and moss photographs laid on the island
export const ROCK_TEXTURE = '/img/me/rock.webp'
export const MOSS_TEXTURE = '/img/me/moss.webp'

// ── Grass ──

// Live, not a control yet

// A blade is the colour of the moss under its root. Toward the tip it gets
// `lift` times lighter, pulled `warm` of the way to GRASS_TIP. `blur` is the
// mip level the moss is read at, so a clump shares a colour instead of every
// blade taking a different speck of the photograph. GRASS_BASE stands in for
// the moss if the texture never loads.
export const GRASS_BASE = '#1c3412'
export const GRASS_TIP = '#b4be52'
export const GRASS_LOOK = { lift: 2.2, warm: 0.28, blur: 5 }

// The seed heads' colour
export const SEED_HEAD = '#e6dcae'

// How round a flat blade shades
export const GRASS_ROUNDING = 0.55

// How much key light comes through a blade from behind
export const GRASS_GLOW = 0.3

// Wind: two sines across the crown at different scale, speed and heading,
// their strength, and a gust passing every `period` seconds
export const WIND = {
  strength: 0.22,
  waves: [[1.7, 0.9, 0.6, 0.8], [3.9, 1.7, -0.7, 0.5]] as [number, number, number, number][],
  gust: { period: 7, strength: 0.4, width: 0.45 },
}

// How the growth answers the island being turned. A turn drags it behind
// by `drag` per radian a second, a tip by `tilt` per radian, and a fast spin
// throws it outward by `flare`. Each is a spring, so it swings on past when
// the turning stops: `stiffness` is how fast it comes back, `damping` how
// soon it settles.
export const SWING = { stiffness: 42, damping: 4.4, drag: 0.075, tilt: 1.1, flare: 0.008 }

// How much of that reaches the grass, and the most wind and turning
// together may lean a blade
export const GRASS_TURN = { amount: 0.45, max: 0.7 }

// What hangs off the rim: how much of the wind and of the turning it takes,
// the seconds of delay per unit down its length, which is what makes it
// ripple, and the furthest it may swing from straight down, in radians
export const HANG = { wind: 0.75, lag: 0.55, turn: 1, max: 1 }

// How a head joins its stem, both in head sizes. The stem's last stretch runs
// `NECK` straight in behind the head, and ends in a swelling this tall that
// widens to this radius under the petals.
export const NECK = 0.45
export const RECEPTACLE = { height: 0.22, radius: 0.11 }

// Every leaf's free end flutters: how far against its length, and how fast
export const FLUTTER = { reach: 0.05, speed: 2.7 }

// What stands up off the crown, the flowers and their stems: the lean in
// radians it takes from the wind and from the turning, the seconds of delay
// per unit up its length, and the furthest it may lean. A head sits up to
// 3.9 units above the rim, so a hundredth of a radian moves it a long way.
export const LEAN = { wind: 0.2, lag: 0.25, turn: 0.1, max: 0.08 }

// A petal's free end flutters less than a leaf's
export const PETAL_FLUTTER = { reach: 0.03, speed: 2.1 }

// Build: read once when the scene is made

// Blades on the crown: how many, how many clumps they gather in, the share
// that grow in a clump rather than as stragglers, and how far a clump
// spreads. Height and width are rig units, before the clump's own scale.
export const GRASS = { count: 4500, clumps: 60, clumped: 0.8, spread: 0.12, height: [0.12, 0.3] as [number, number], width: [0.012, 0.02] as [number, number] }

// Bare patches where the rock breaks through as an outcrop
export const BARE = { count: 6, radius: [0.12, 0.26] as [number, number] }

// Small gaps in the grass where the moss shows
export const GAPS = { count: 8, radius: [0.06, 0.12] as [number, number] }

// Low mown looking stretches: how many, how wide, how short they cut
export const MOWN = { count: 4, radius: 0.28, height: 0.35 }

// Turf colour families. Each clump picks one; the numbers multiply the
// blade's own base to tip gradient. Dry yellow green, deep shade, a bluish
// clump, and plain, with how often each comes up.
export const TURF = [
  { tone: [1.25, 1.12, 0.55], weight: 0.22 },
  { tone: [0.55, 0.72, 0.58], weight: 0.25 },
  { tone: [0.78, 0.95, 1.2], weight: 0.12 },
  { tone: [1, 1, 1], weight: 0.41 },
]

// How much each blade's colour varies from its clump
export const GRASS_VARY = 0.12

// Tall tufts rising above the rest
export const TALL_TUFTS = { count: 10, blades: 22, height: [0.42, 0.68] as [number, number] }

// Seed stalks: thin stems ending in a small pale head (start of the head
// along the stalk, its half width)
export const SEED_STALKS = { count: 16, height: [0.55, 0.9] as [number, number], head: [0.8, 0.02] as [number, number] }

// Near the rim blades grow longer and droop over the edge. `droop` is the
// most a tip drops, against the blade's height. No blade roots within
// `inset` of the rock's edge, and one that hangs below its root has to be
// `clear` past the edge before it does, or it would come out through the wall.
export const RIM_GRASS = { from: 0.82, length: 1.7, droop: 1, inset: 0.02, clear: 0.04 }

// Thick tufts on the crown's edge, arching out over it: how far they lean
// out and how far they would droop if the rock let them. Their blades are
// wider than the crown's: one out against the sky on its own breaks into
// dots once it is much thinner than a printed pixel.
export const RIM_TUFTS = {
  count: 30,
  blades: 12,
  height: [0.22, 0.4] as [number, number],
  width: [0.024, 0.036] as [number, number],
  lean: 0.8,
  droop: [0.9, 1.3] as [number, number],
}

// A fringe of blades all the way round the edge, rooted within `back` of
// it and arching out over it, the thing that hides where the rock stops.
// It comes in runs: `runs` is how many swells of longer growth go round the
// island, `thin` the share of blades dropped where it is shortest.
export const FRINGE = {
  count: 1500,
  back: 0.11,
  height: [0.1, 0.22] as [number, number],
  width: [0.022, 0.036] as [number, number],
  lean: [0.55, 0.95] as [number, number],
  droop: [0.7, 1.5] as [number, number],
  splay: 0.45,
  runs: 9,
  thin: 0.5,
}

// Leafy vines trailing off the rim: `each` at every moss spill, spread
// this many radians either side of it, and `loose` shorter ones anywhere
// else. Length is how far one hangs, `spacing` the gap between its leaves,
// `leaf` their size at the top and at the end, `clear` how far it keeps
// off the rock.
export const VINES = {
  each: 5,
  spread: 0.32,
  loose: 5,
  length: [0.35, 1] as [number, number],
  spacing: 0.07,
  leaf: [0.17, 0.09] as [number, number],
  clear: 0.04,
}

// Which leaf tiles the vines take, one kind to a vine: heart, small round, oval
export const VINE_LEAVES = [4, 7, 1]

// Shorter round the crystal's foot and under the flowers
export const GRASS_CLEAR = { crystal: 0.55, short: 1.15, stems: 0.25 }

// Contact shading: how dark grass and ground get round the crystal's
// foot, under leaves and bushes, at the base of tall tufts, at the very
// rim, and under the overhang where blades hang down
export const CONTACT = { foot: 0.6, cover: 0.45, tufts: 0.4, rim: 0.4, overhang: 0.5 }

// Rosettes of round and lobed leaves lying on the moss
export const ROSETTES = 14

// Fern sprays, a few of them big
export const FERNS = { count: 8, big: 3 }

// Bushes big enough to print as shapes: how many, leaves each, radius
export const BUSHES = { count: 3, leaves: 26, radius: 0.17 }

// Mushrooms in small groups, with their cap and stem colours
export const MUSHROOMS = { groups: 3, each: [2, 4] as [number, number], cap: '#c49a6c', stem: '#e9dfcc' }

// Tiny flowers gathered into drifts
export const TINY_FLOWERS = { drifts: 4, each: 8, spread: 0.12 }

// Pebbles half sunk in the moss, near the rim and round the cluster
export const PEBBLES = 90

// ── Flowers ──

// Live, not a control yet

// Petals in the visit's hue too: tints of it, one deeper, a cream and one
// quiet shade from the far side of the wheel for relief. A string is a
// fixed colour.
export const PETAL_TONES: ({ l: number, c: number, shift: number } | string)[] = [
  { l: 0.84, c: 0.09, shift: 0 },
  { l: 0.74, c: 0.13, shift: 0 },
  { l: 0.9, c: 0.05, shift: 12 },
  { l: 0.52, c: 0.15, shift: 15 },
  '#f6ead2',
  { l: 0.64, c: 0.05, shift: 180 },
]

// How dark a petal's back face is
export const PETAL_UNDERSIDE = 0.78

// How much key light comes through a petal from behind
export const PETAL_GLOW = 0.35

// How light a leaf's underside is, and how much light comes through it
export const LEAF_UNDERSIDE = 1.15
export const LEAF_GLOW = 0.2

// Alpha the cut out happens at
export const CUTOUT = 0.5

// How strongly the texture's own brightness reads as relief
export const PETAL_BUMP = 1.2

// Build: read once when the scene is made

// Photographed sheets the modelled surfaces are mapped onto, and the
// tileable rock and moss
export const PETAL_SHEET = '/img/me/petals.webp'
export const LEAF_SHEET = '/img/me/leaves.webp'
export const CENTRE_SHEET = '/img/me/centres.webp'

// Every image the specimen waits on before it is revealed. The page asks for
// them in its head, so they arrive while the script is still loading.
export const SCENE_TEXTURES = [PETAL_SHEET, LEAF_SHEET, CENTRE_SHEET, ROCK_TEXTURE, MOSS_TEXTURE]

// Grid tiles are [column, row], row 0 at the top of the sheet. Petals
// and leaves are 3 by 3, centres 2 by 2. TILE_INSET is the share of a
// tile trimmed off each edge.
export type Tile = [number, number]
export const TILE_INSET = 0.02

// How high the centre's dome stands, against its width
export const CENTRE_DOME = 0.16

// The kinds of flower a head can be
export type Species = 'daisy' | 'anemone' | 'poppy' | 'rose' | 'cosmos' | 'tulip' | 'bud' | 'tiny'

// Petal tiles: broad round, long narrow, ruffled; heart notched, pointed,
// spoon; crinkled poppy, tall tulip, small oval. Each whorl is a count,
// how far open in radians from the facing axis, and length against the
// head.
export const SPECIES: Record<Species, {
  petal: Tile
  bend: { curl: number, cup: number, fold: number, twist: number }
  whorls: { count: [number, number], open: [number, number], length: number }[]
  centre?: number
  centreSize: number
  sepals?: boolean
}> = {
  daisy: {
    petal: [1, 0],
    bend: { curl: 0.15, cup: 0.08, fold: 0, twist: 0.1 },
    whorls: [{ count: [14, 16], open: [1.4, 1.55], length: 1.05 }, { count: [10, 12], open: [1.25, 1.4], length: 0.9 }],
    centre: 0,
    centreSize: 0.62,
  },
  anemone: {
    petal: [0, 0],
    bend: { curl: 0.35, cup: 0.3, fold: 0, twist: 0.12 },
    whorls: [{ count: [6, 7], open: [1.05, 1.3], length: 1 }],
    centre: 1,
    centreSize: 0.55,
  },
  poppy: {
    petal: [0, 2],
    bend: { curl: -0.2, cup: 0.55, fold: 0, twist: 0.2 },
    whorls: [{ count: [4, 6], open: [0.65, 0.9], length: 1.1 }],
    centre: 2,
    centreSize: 0.5,
  },
  rose: {
    petal: [0, 1],
    bend: { curl: 0.45, cup: 0.45, fold: 0, twist: 0.15 },
    whorls: [{ count: [5, 5], open: [1.05, 1.25], length: 1 }, { count: [5, 5], open: [0.55, 0.75], length: 0.75 }],
    centre: 3,
    centreSize: 0.45,
  },
  cosmos: {
    petal: [2, 0],
    bend: { curl: 0.2, cup: 0.15, fold: 0, twist: 0.25 },
    whorls: [{ count: [8, 8], open: [1.25, 1.4], length: 1 }],
    centre: 0,
    centreSize: 0.45,
  },
  // The tiny flowers in the grass, placed by the ground cover, not HEADS
  tiny: {
    petal: [2, 2],
    bend: { curl: 0.3, cup: 0.3, fold: 0, twist: 0.1 },
    whorls: [{ count: [5, 5], open: [1.1, 1.35], length: 1 }],
    centre: 0,
    centreSize: 0.5,
  },
  tulip: {
    petal: [1, 2],
    bend: { curl: -0.25, cup: 0.5, fold: 0, twist: 0.08 },
    whorls: [{ count: [3, 3], open: [0.22, 0.32], length: 1.15 }, { count: [3, 3], open: [0.12, 0.2], length: 1.08 }],
    centreSize: 0,
    sepals: true,
  },
  bud: {
    petal: [2, 2],
    bend: { curl: -0.35, cup: 0.6, fold: 0, twist: 0.3 },
    whorls: [{ count: [5, 5], open: [0.05, 0.14], length: 0.8 }],
    centreSize: 0,
    sepals: true,
  },
}

// Centre tiles: daisy disc, anemone boss, poppy capsule, rose stamens
export const CENTRE_TILES: Tile[] = [[0, 0], [1, 0], [0, 1], [1, 1]]

// Leaf tiles: lance, oval, serrated; deeply lobed, grass, heart; feathery,
// glossy, small round. Stems and the rosette take different kinds, and
// the last entry, the grass blade, makes the sepals.
export const LEAF_TILES: Tile[] = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2], [1, 1]]

// Which leaf tiles the stems and the rosette take
export const STEM_LEAVES = [0, 1, 2, 4, 6]
export const ROSETTE_LEAVES = [3, 5, 7, 1]

// ── Surroundings ──

// Live, not a control yet

// How much a garden piece shows face on
export const GARDEN_FACE = 0.06

// Dust motes: how big in rig units, and their colour and opacity per theme
export const MOTE_SIZE = 0.035
export const MOTE = { light: { colour: '#5a3d22', opacity: 0.3 }, dark: { colour: '#ffe7c4', opacity: 0.45 } }

// Build: read once when the scene is made

// Glass pieces round the specimen in three layers, in rig units. Not
// transmissive, three will not show one transmissive object through
// another, so these read as glass by a fresnel edge. `opacity` is the
// whole layer, `face` how much a piece shows face on.
export const GARDEN = {
  far: { count: 4, z: [-9, -5.5], size: [0.5, 1.1], opacity: 0.55 },
  mid: { clusters: [[-3.3, -1.7, -3], [3.5, 1.5, -2.6]], each: 2, opacity: 0.7 },
  near: { pieces: [[-3.9, 2.4, 4.2, 1.6], [4.2, -2.5, 4.6, 1.9]], opacity: 0.35 },
} as const

// How fast the garden pieces turn, radians per second
export const GARDEN_SPIN = 0.05

// Loose petals tumbling down: how many, how fast they fall
export const DRIFT_PETALS = 12
export const DRIFT_FALL: [number, number] = [0.05, 0.12]

// How many dust motes float round the specimen
export const MOTE_COUNT = 50

// ── Backdrop ──

// Live, not a control yet

// The colours the backdrop drifts through, behind and inside the glass.
// One family per visit, all shades of the hue the page picked: OKLCH
// lightness and chroma, and `shift` degrees of turn off the hue.
export const GLOW_TONES = {
  dark: [
    { l: 0.6, c: 0.16, shift: 0 },
    { l: 0.46, c: 0.16, shift: 25 },
    { l: 0.52, c: 0.1, shift: -25 },
    { l: 0.27, c: 0.03, shift: 0 },
  ],
  light: [
    { l: 0.64, c: 0.12, shift: 0 },
    { l: 0.5, c: 0.13, shift: 25 },
    { l: 0.72, c: 0.07, shift: -25 },
    { l: 0.42, c: 0.02, shift: 0 },
  ],
}

// Build: read once when the scene is made

// How many hues the backdrop mixes, one shader slot each
export const GLOW_COUNT = GLOW_TONES.dark.length

// ── Bloom ──

// Build: read once when the scene is made

// Samples on the composer target, capped by the device
export const MSAA_SAMPLES = 8

// Transmission runs at this share of the frame. The frame is already at
// print resolution, so it runs at full scale.
export const TRANSMISSION_SCALE = 1

// ── Print ──
// The last thing that happens to the frame: it is cut into big pixels and
// every pixel is printed in one of a handful of colours, an ordered
// threshold pattern deciding which when a tone falls between two. Done
// after the tone map, on what the screen will actually show.

// Live, not a control yet

// The inks, dark to light: a grey ramp with a breath of the visit's hue,
// so the objects carry the colour and the print does not tint everything.
// 'page' is the page's own background, so the print sits on its paper.
export type Ink = 'page' | { l: number, c: number, shift?: number }
export const DITHER_INKS: { light: Ink[], dark: Ink[] } = {
  dark: ['page', { l: 0.3, c: 0.016 }, { l: 0.52, c: 0.02 }, { l: 0.76, c: 0.016 }, { l: 0.95, c: 0.012 }],
  light: [{ l: 0.26, c: 0.016 }, { l: 0.46, c: 0.02 }, { l: 0.66, c: 0.016 }, { l: 0.84, c: 0.012 }, 'page'],
}

// Build: read once when the scene is made

// One printed pixel, in CSS pixels. The whole frame renders at this
// resolution, one canvas pixel per printed pixel. A screen whose short side
// is under SMALL_SCREEN prints finer, or a phone gets the specimen only a
// hundred or so printed pixels across.
export const DITHER_PIXEL = 3
export const DITHER_PIXEL_SMALL = 2
export const SMALL_SCREEN = 600

export function printPixel(width: number, height: number): number {
  return Math.min(width, height) < SMALL_SCREEN ? DITHER_PIXEL_SMALL : DITHER_PIXEL
}
