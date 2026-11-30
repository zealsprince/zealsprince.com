// Hand-off between the stage, which sits on top and gets the pointer and the
// keyboard, and the scene, which sits underneath and owns the crystal.

/** Radians the stage asked for since the scene last looked */
export const turn = {
  yaw: 0,
  pitch: 0,
  /** True while a finger or the mouse is holding the crystal, which pauses the idle spin */
  held: false,
}

/**
 * The stage element. The scene reads its box every frame instead of caching
 * a page offset: on a client navigation the layout fades the old page out
 * above the new one, so any offset measured at mount is off by the whole
 * old page, and nothing resizes when the old page goes.
 */
export const frame: { element: HTMLElement | null } = { element: null }

/**
 * Whether the stage is anywhere near the viewport. Reactive, because the
 * scene stops its frames while this is false and needs waking when it flips
 * back. True until the stage says otherwise, so a first frame always draws.
 */
export const view = $state({ visible: true })

/** Pixels of drag to radians of turn */
export const DRAG = 0.008

export function drag(dx: number, dy: number) {
  turn.yaw += dx * DRAG
  turn.pitch += dy * DRAG
}

export function nudge(yaw: number, pitch: number) {
  turn.yaw += yaw
  turn.pitch += pitch
}

// One object reused every frame, so draining the input allocates nothing
const taken = { yaw: 0, pitch: 0 }

/** The scene drains what has piled up once per frame */
export function take(): { yaw: number, pitch: number } {
  taken.yaw = turn.yaw
  taken.pitch = turn.pitch

  turn.yaw = 0
  turn.pitch = 0

  return taken
}
