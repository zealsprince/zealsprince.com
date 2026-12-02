<script lang="ts">
  import type { Quad } from '$/lib/client/shader'
  import { holdOnScroll } from '$/lib/client/hold'
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { mountQuad } from '$/lib/client/shader'
  import { onMount } from 'svelte'
  import frag from './metaballs.frag.glsl'

  interface Props {
    /**
     * The layer itself, so the stage can lean it with the pointer. The stage
     * writes its lean straight onto the style rather than through a prop,
     * since it does that every frame.
     */
    surface?: HTMLElement
  }

  let { surface = $bindable() }: Props = $props()

  // The kit's own tokens, in the order the shader takes them. Fallbacks are
  // the same values kit.scss sets, for the frame before the stylesheet lands.
  const TOKENS = [
    ['u_pink', '--tn-pink', '#ff0153'],
    ['u_purple', '--tn-purple', '#6d0198'],
    ['u_violet', '--tn-violet', '#755dd5'],
    ['u_blue', '--tn-blue', '#3788d1'],
    ['u_cyan', '--tn-cyan', '#43fdff'],
    ['u_magenta', '--tn-magenta', '#ff47ff'],
  ] as const

  // The field is soft everywhere, so it carries at well under screen
  // resolution. A quarter of the pixels, and nobody can tell.
  const SCALE = 0.5

  // What is left of the field once the hero has gone
  const HOLD = 0.4

  let canvas: HTMLCanvasElement | undefined = $state()
  let lit = $state(false)
  let live = $state(true)

  /** `#rrggbb` to 0..1, which is what the shader wants */
  function rgb(hex: string): [number, number, number] {
    const value = Number.parseInt(hex.replace('#', ''), 16)

    return [((value >> 16) & 0xFF) / 255, ((value >> 8) & 0xFF) / 255, (value & 0xFF) / 255]
  }

  onMount(() => {
    if (!canvas || !surface)
      return

    const style = getComputedStyle(surface)
    const colours = TOKENS.map(([name, token, fallback]) => {
      const read = style.getPropertyValue(token).trim()

      return [name, rgb(/^#[0-9a-f]{6}$/i.test(read) ? read : fallback)] as const
    })

    const quad: Quad = mountQuad(canvas, {
      frag,
      scale: SCALE,
      still: prefersReducedMotion(),
      frame: (u) => {
        for (const [name, [r, g, b]] of colours)
          u.v3(name, r, g, b)
      },
    })

    live = quad.live

    if (!quad.live) {
      quad.destroy()

      return
    }

    requestAnimationFrame(() => (lit = true))

    // It stops drawing once the field is down to its hold, and in a
    // background tab. The canvas keeps its last frame either way, so the
    // colour behind the article stays where the hero left it.
    let held = false
    let away = document.hidden

    const park = () => quad.setPaused(held || away)

    const unhold = holdOnScroll(surface, {
      span: 1.3,
      floor: HOLD,
      onchange: (_progress, _level, settled) => {
        held = settled
        park()
      },
    })

    const visibility = () => {
      away = document.hidden
      park()
    }

    document.addEventListener('visibilitychange', visibility)

    return () => {
      unhold()
      document.removeEventListener('visibilitychange', visibility)
      quad.destroy()
    }
  })
</script>

<!-- Fixed behind the page, wider than the screen so a blob that drifts
     past the deck's corner has somewhere to go. The article panel is a
     later sibling, so it slides over this the way it would a scene. -->
<div class="tn-blobs" class:lit class:flat={!live} bind:this={surface} aria-hidden="true">
  <canvas bind:this={canvas}></canvas>
</div>

<style lang="scss">
  // They drift against the stage's lean, so the deck in front of them reads
  // as nearer than they are.
  .tn-blobs {
    // The field covers far more of the page than three hard-edged blobs did,
    // and on the light page that much saturation reads through the copy
    --strength: 1;
    --hold: 1;

    position: fixed;
    // Wider than the screen by more than the lean below can move it. The
    // field is cut off at the canvas edge, and flush with the viewport the
    // lean drags that cut into view as a hard line down the side.
    top: -2.5rem;
    left: -2.5rem;
    right: -2.5rem;
    // Pinned, rather than an inset the phone's browser chrome moves: every
    // canvas resize clears it until the next paint, so the field flickers
    height: calc(100lvh + 5rem);
    z-index: -1;
    pointer-events: none;
    opacity: var(--hold, 1);
    translate: calc(var(--lean-x, 0) * -18px) calc(var(--lean-y, 0) * -12px);
  }

  :global(:root.light) .tn-blobs {
    --strength: 0.75;
  }

  canvas {
    display: block;
    width: 100%;
    height: 100%;
    opacity: var(--strength);
  }

  // The opening: it comes up once the first frame is on the canvas, rather
  // than switching on. Only when app.html stamped `reveal`, so without
  // scripts or with reduced motion the field is simply there.
  :global(.reveal) canvas {
    opacity: 0;
    transition: opacity 1.4s ease-out;
  }

  :global(.reveal) .lit canvas {
    opacity: var(--strength);
  }

  // No WebGL: the three blobs as static gradients, in their home positions
  .flat {
    background:
      radial-gradient(circle at 78% 20%, color-mix(in srgb, var(--tn-blue) 90%, transparent), transparent 46%),
      radial-gradient(circle at 60% 38%, color-mix(in srgb, var(--tn-cyan) 70%, transparent), transparent 26%),
      radial-gradient(circle at 18% 82%, color-mix(in srgb, var(--tn-pink) 90%, transparent), transparent 38%),
      radial-gradient(circle at 33% 69%, color-mix(in srgb, var(--tn-purple) 85%, transparent), transparent 28%),
      radial-gradient(circle at 30% 14%, color-mix(in srgb, var(--tn-magenta) 70%, transparent), transparent 18%);
  }
</style>
