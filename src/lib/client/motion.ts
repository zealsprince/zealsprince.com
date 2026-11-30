/** True when the visitor asked the OS for less motion. Scenes freeze on it. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined')
    return false

  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
