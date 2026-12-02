// LandingHeroBackground.vue's script as a plain function: the metaball shader
// on its own quad, sized at the perf tier's bgResScale, reading the accent
// from the theme. The context, the quad, the frame loop and the recovery from
// a lost context all live in $/lib/client/shader; what is left here is what is
// this page's own.

import type { Quad } from '$/lib/client/shader'
import { mountQuad } from '$/lib/client/shader'
import fragSrc from './background.frag.glsl'
import { useGlobePerf } from './perf'
import { cssVar, isLightTheme, parseColor } from './theme'

export interface BackgroundOptions {
  /** Scales the drift rate. Read once, at mount. */
  speed?: number
  /** Mount with the render loop parked, for reduced motion. One frame is still drawn. */
  paused?: boolean
}

type Vec3 = [number, number, number]

function toVec3(color: string): Vec3 | null {
  if (color === '')
    return null

  const [r, g, b] = parseColor(color)

  return [r / 255, g / 255, b / 255]
}

function blendVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
}

export function mountBackground(canvasEl: HTMLCanvasElement, options: BackgroundOptions = {}) {
  const speed = options.speed ?? 1
  const { params: perfParams, onChange } = useGlobePerf()

  // The accent as a vec, with its raised neighbour on the ramp. The fallback
  // is hivecom.net's lime, for the frames before the theme resolves.
  let baseColor: Vec3 = [0.655, 0.988, 0.184]
  let altColor: Vec3 = [0.5, 0.92, 0.32]

  // Whether a real accent has been read off the theme yet. Until one has,
  // every frame tries again: on a hard reload the loading screen is still
  // fading in while this canvas ticks, and getComputedStyle comes back empty.
  let accentResolved = false

  // Random phase in seconds, so two of these never drift in lockstep
  const timeOffset = Math.random() * 100

  function readAccentColors() {
    const palette = isLightTheme() ? 'light' : 'dark'
    const accent = toVec3(cssVar(`--${palette}-color-accent`))

    if (accent == null)
      return

    const raised = toVec3(cssVar(`--${palette}-color-bg-accent-raised`))

    baseColor = accent
    altColor = blendVec3(baseColor, raised ?? baseColor, 0.35)
    accentResolved = true
  }

  const themeObserver = new MutationObserver(() => {
    accentResolved = false
    readAccentColors()
  })

  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  readAccentColors()

  const quad: Quad = mountQuad(canvasEl, {
    frag: fragSrc,
    // The tier scales the canvas down hard on its own, so the pixel ratio
    // goes in whole rather than capped
    maxDpr: Number.POSITIVE_INFINITY,
    scale: () => perfParams().bgResScale,
    paused: options.paused,
    frame: (uniforms, time) => {
      if (!accentResolved)
        readAccentColors()

      // The shader runs on its own clock: the page's drift rate and a phase
      // of this instance's own
      uniforms.f('u_time', time * speed + timeOffset)
      uniforms.v3('u_base_color', ...baseColor)
      uniforms.v3('u_alt_color', ...altColor)
    },
  })

  // The perf probe can lower bgResScale after mount; the backing store
  // follows it down
  const stopPerf = onChange(quad.resize)

  return {
    setPaused: quad.setPaused,

    destroy() {
      stopPerf()
      themeObserver.disconnect()
      quad.destroy()
    },
  }
}
