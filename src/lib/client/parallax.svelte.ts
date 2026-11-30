import type { SceneProps } from '$/types/Scene'
import { lerp } from '$/lib/client/math'

/**
 * Smoothed cursor offset for the scenes, from -0.5 to 0.5 on each axis with
 * 0 at the centre of the viewport. Before the cursor has moved the offset
 * stays centred, so a page never loads with the camera pulled to a corner.
 */
export class Parallax {
  x = $state(0)
  y = $state(0)

  update(props: SceneProps, width: number, height: number, delta: number) {
    const idle = props.mouseX === 0 && props.mouseY === 0
    const targetX = idle ? 0 : props.mouseX / width - 0.5
    const targetY = idle ? 0 : props.mouseY / height - 0.5

    // Frame rate independent ease, settling in about a second
    const t = 1 - Math.exp(-delta * 3)

    this.x = lerp(this.x, targetX, t)
    this.y = lerp(this.y, targetY, t)
  }
}
