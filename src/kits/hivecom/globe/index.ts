// LandingHeroGlobe.vue's script as a plain function: load the data, start
// the renderer at the perf tier's settings, park it while it's off screen,
// and say when the first frame has been painted.

import type { GlobeInstance } from 'globe.gl'
import { useGlobeData } from './data'
import { useGlobePerf } from './perf'
import { useGlobeRenderer } from './renderer'

export interface LandingGlobe {
  /** Resolves once the globe is up, rejects if it never comes up */
  ready: Promise<GlobeInstance>
  fireFrom: (lat: number, lng: number) => void
  pause: () => void
  resume: () => void
  destroy: () => void
}

export function mountLandingGlobe(container: HTMLDivElement): LandingGlobe {
  const { loadGlobeData } = useGlobeData()
  const { params: perfParams, startProbe, stopProbe } = useGlobePerf()
  const { init, destroy: destroyRenderer, pause, resume, fireFrom } = useGlobeRenderer()

  // Parks the globe (render loop, tick, arc spawning) while the hero is off screen.
  // The post chain is far too expensive to run for nobody.
  let visibilityObserver: IntersectionObserver | null = null
  let destroyed = false

  const ready = (async () => {
    const {
      allCentroids,
      sourceCentroids,
      featureCollection,
      scaledArcCount,
      countryUserCounts,
    } = await loadGlobeData()

    const maxArcs = scaledArcCount(perfParams().maxArcs)

    const instance = await init(
      container,
      featureCollection,
      allCentroids,
      sourceCentroids,
      maxArcs,
      perfParams(),
      countryUserCounts,
    )

    if (destroyed)
      throw new Error('Globe destroyed while it was starting')

    // Start the frame-time probe after the globe is visible so we're sampling
    // real render load rather than initialisation overhead.
    startProbe()

    // rootMargin keeps a little slack so the globe is already turning again by
    // the time it scrolls back into view.
    visibilityObserver = new IntersectionObserver((entries) => {
      const entry = entries[0]
      if (!entry)
        return

      if (entry.isIntersecting)
        resume()
      else
        pause()
    }, { rootMargin: '100px 0px' })
    visibilityObserver.observe(container)

    // Wait for two animation frames so the first WebGL frame has actually
    // been painted before we signal readiness. Without this the planet ghost
    // can fade out a tick before the globe shows up.
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

    return instance
  })()

  function destroy() {
    destroyed = true
    visibilityObserver?.disconnect()
    visibilityObserver = null
    stopProbe()
    destroyRenderer()
    container.replaceChildren()
  }

  return { ready, fireFrom, pause, resume, destroy }
}
