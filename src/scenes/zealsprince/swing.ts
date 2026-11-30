import type { Materials } from './materials'
import { SWING } from './dials'

// A value that chases a target the way a weight on a spring would: it gets
// there late, goes past and comes back
function spring() {
  let at = 0
  let speed = 0

  return (target: number, dt: number) => {
    speed += ((target - at) * SWING.stiffness - speed * SWING.damping) * dt
    at += speed * dt

    return at
  }
}

// The fastest turn it answers, radians a second. A flick can go far past
// this for a frame, and the grass has no business lying flat for it.
const FASTEST = 7

// The spring is stepped in pieces no longer than this, so a long frame
// can't throw it
const PIECE = 1 / 120

// What the island's turning does to the things growing on it, worked out
// once a frame and handed to the grass, the leaves and the vines
export function createSwing(wind: Materials['wind']) {
  const trail = spring()
  const lean = spring()
  const fling = spring()
  let lastYaw: number | undefined

  /** `yaw` and `pitch` are the specimen's turn this frame, pitch with its resting tilt in */
  function step(yaw: number, pitch: number, delta: number) {
    const turned = lastYaw === undefined || !delta ? 0 : (yaw - lastYaw) / delta
    const rate = Math.max(-FASTEST, Math.min(FASTEST, turned))

    lastYaw = yaw

    let spin = 0
    let tip = 0
    let flare = 0

    for (let left = Math.min(delta, 0.1); left > 0; left -= PIECE) {
      const dt = Math.min(PIECE, left)

      spin = trail(rate * SWING.drag, dt)
      tip = lean(pitch * SWING.tilt, dt)
      flare = fling(rate * rate * SWING.flare, dt)
    }

    // Down, as the tipped and turned specimen sees it: the way everything
    // on it sags. Straight down in its own space is where it was built to hang.
    const sag = Math.sin(tip)

    wind.uSpin.value = spin
    wind.uPull.value.set(-sag * Math.sin(yaw), sag * Math.cos(yaw))
    wind.uFlare.value = Math.max(0, flare)
  }

  return { step }
}
