/**
 * Resolves once the browser has had a turn: input, a frame, whatever was
 * waiting. Awaited between the steps of a long job so it never holds the
 * thread for all of it. A timer and not an animation frame, because frames
 * stop in a hidden tab and the job would stall there.
 */
export function nextTask(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve))
}

/** Resolves on the next animation frame, once whatever is waiting has been drawn */
export function nextFrame(): Promise<void> {
  return new Promise(resolve => requestAnimationFrame(() => resolve()))
}
