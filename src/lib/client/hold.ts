/**
 * A hero backdrop that stays behind the rest of the page.
 *
 * The pages with a WebGL scene keep it fixed under the article, so the
 * content panel has something to be translucent over all the way down. A
 * kit that draws its own backdrop gets the same here: it fades as the hero
 * leaves, but down to a floor rather than to nothing.
 *
 * Writes three properties on the element: `--hold`, 1 in the hero and the
 * floor past it; `--hold-progress`, the other way round, for a layer that
 * belongs to the hero alone and has to get out of the way; and
 * `--hold-shift`, the drift, in pixels.
 */

import { prefersReducedMotion } from './motion'

export interface HoldOptions {
  /** Viewports of scroll the fade takes */
  span?: number
  /** What is left of the backdrop once the hero has gone */
  floor?: number
  /**
   * How far the layer drifts up over that span, in pixels. Bounded, unlike
   * a rate against raw scroll: a long page would otherwise drag the layer
   * off its own edge. Ignored under reduced motion.
   */
  shift?: number
  /**
   * The hero's progress, 0 at the top and 1 once the hold is reached, with
   * the level the backdrop is at. `settled` is the cue to park a render
   * loop: the canvas keeps its last frame, which is all the hold needs.
   */
  onchange?: (progress: number, level: number, settled: boolean) => void
}

export function holdOnScroll(el: HTMLElement, options: HoldOptions = {}) {
  const span = options.span ?? 1.5
  const floor = options.floor ?? 0.35
  const shift = prefersReducedMotion() ? 0 : (options.shift ?? 0)

  let settled = false

  function scrolled() {
    const progress = Math.min(1, window.scrollY / ((window.innerHeight || 1) * span))
    const level = floor + (1 - floor) * (1 - progress)

    el.style.setProperty('--hold', `${level}`)
    el.style.setProperty('--hold-progress', `${progress}`)
    el.style.setProperty('--hold-shift', `${progress * shift}px`)

    // Only on the way in and out of the hold, so a caller can start and stop
    // a loop on it without doing that every scroll event
    const next = progress === 1

    if (next !== settled || progress === 0) {
      settled = next
      options.onchange?.(progress, level, settled)
    }
  }

  scrolled()
  window.addEventListener('scroll', scrolled, { passive: true })
  window.addEventListener('resize', scrolled)

  return () => {
    window.removeEventListener('scroll', scrolled)
    window.removeEventListener('resize', scrolled)
  }
}
