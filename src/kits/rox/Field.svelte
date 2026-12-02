<script lang="ts">
  import { holdOnScroll } from '$/lib/client/hold'
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { theme } from '$/lib/client/theme.svelte'
  import { onMount } from 'svelte'

  /**
   * The page's backdrop: rox.music's dot field, the accent glow behind the
   * hero window, and a slow swell lighting the dots it passes over. Fixed,
   * so the article has it behind them the way a page with a scene does.
   *
   * The dim field is a background on the layer and the lit dots are drawn
   * here, so the two have to agree on the 8px step and on where the first
   * dot sits.
   */
  const GRID = 8
  const HALF = GRID / 2

  // The swell is two waves over the hero: a broad one that beats across it
  // in both directions, and a diagonal one drifting against it. Periods are
  // in widths and heights of the hero, rates in radians a second, so a turn
  // of the slowest is around two minutes.
  const WAVE = { x: 1.5, y: 0.9, rateX: 0.11, rateY: 0.08, weight: 0.58 }
  const DRIFT = { x: 1.1, y: 0.7, rate: 0.06, weight: 0.42 }

  // Where a dot starts to light, and how bright the brightest get. Well
  // under half the dots are over the line at any moment.
  const FLOOR = 0.46
  const PEAK = { dark: 0.75, light: 0.8 }

  // Slow motion needs no more than this, and the field is the only thing on
  // the page drawing every frame
  const FPS = 30

  // What is left of the field once the hero has gone
  const HOLD = 0.5

  const TAU = Math.PI * 2

  let layer: HTMLDivElement | undefined = $state()
  let canvas: HTMLCanvasElement | undefined = $state()

  /** Set on mount, so the theme watcher below can reach the live canvas */
  let refresh: (() => void) | undefined

  onMount(() => {
    if (!canvas || !layer)
      return

    const node = canvas
    const ctx = node.getContext('2d')!

    let dpr = 1
    let width = 0
    let height = 0
    let cols = 0
    let rows = 0

    // The canvas holds a colour where the rest of the page holds a token,
    // and the accent is a different amber per theme
    let accent = '#ffb300'

    function readAccent() {
      const read = getComputedStyle(node).getPropertyValue('--rx-accent').trim()

      if (read)
        accent = read
    }

    // The waves factor into one term per column and one per row, so a frame
    // costs a few hundred sines rather than one per dot
    let waveX = new Float32Array(0)
    let driftSin = new Float32Array(0)
    let driftCos = new Float32Array(0)
    let waveY = new Float32Array(0)
    let diagSin = new Float32Array(0)
    let diagCos = new Float32Array(0)

    function resize() {
      const box = node.getBoundingClientRect()

      if (!box.width || !box.height)
        return

      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = box.width
      height = box.height
      node.width = Math.round(width * dpr)
      node.height = Math.round(height * dpr)

      cols = Math.ceil(width / GRID)
      rows = Math.ceil(height / GRID)

      waveX = new Float32Array(cols)
      driftSin = new Float32Array(cols)
      driftCos = new Float32Array(cols)
      waveY = new Float32Array(rows)
      diagSin = new Float32Array(rows)
      diagCos = new Float32Array(rows)
    }

    function paint(time: number) {
      if (!cols || !rows)
        return

      for (let i = 0; i < cols; i++) {
        const u = (i * GRID + HALF) / width

        waveX[i] = Math.sin(u * WAVE.x * TAU + time * WAVE.rateX)

        const phase = u * DRIFT.x * TAU + time * DRIFT.rate

        driftSin[i] = Math.sin(phase)
        driftCos[i] = Math.cos(phase)
      }

      for (let j = 0; j < rows; j++) {
        const v = (j * GRID + HALF) / height

        waveY[j] = Math.cos(v * WAVE.y * TAU - time * WAVE.rateY)

        const phase = v * DRIFT.y * TAU

        diagSin[j] = Math.sin(phase)
        diagCos[j] = Math.cos(phase)
      }

      const peak = theme.current === 'light' ? PEAK.light : PEAK.dark
      const size = Math.max(1, Math.round(2 * dpr))

      ctx.clearRect(0, 0, node.width, node.height)
      ctx.fillStyle = accent

      for (let j = 0; j < rows; j++) {
        const y = Math.round((j * GRID + HALF) * dpr) - size / 2

        for (let i = 0; i < cols; i++) {
          // sin(a + b) by hand, so the diagonal wave comes out of the same
          // two tables as the broad one
          const swell = WAVE.weight * waveX[i] * waveY[j]
            + DRIFT.weight * (driftSin[i] * diagCos[j] + driftCos[i] * diagSin[j])

          if (swell <= FLOOR)
            continue

          const lit = (swell - FLOOR) / (1 - FLOOR)

          ctx.globalAlpha = lit * lit * peak
          ctx.fillRect(Math.round((i * GRID + HALF) * dpr) - size / 2, y, size, size)
        }
      }

      ctx.globalAlpha = 1
    }

    readAccent()
    resize()

    const still = prefersReducedMotion()

    // Reduced motion gets the swell where it stands, so the field still has
    // a shape to it, and nothing moves
    if (still)
      paint(0)

    let raf = 0
    let start = 0
    let last = 0

    function loop(now: number) {
      raf = requestAnimationFrame(loop)

      if (!start)
        start = now

      if (now - last < 1000 / FPS)
        return

      last = now
      paint((now - start) / 1000)
    }

    function run(on: boolean) {
      if (still)
        return

      if (on && !raf) {
        last = 0
        raf = requestAnimationFrame(loop)
      }

      if (!on && raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    // It stops drawing once the field is down to its hold, and in a
    // background tab. The canvas keeps its last frame either way, so the
    // dots it had lit stay lit.
    let held = false
    let away = document.hidden

    function tick() {
      run(!held && !away)
    }

    const unhold = holdOnScroll(layer, {
      span: 1.1,
      floor: HOLD,
      onchange: (_progress, _level, settled) => {
        held = settled
        tick()
      },
    })

    const visibility = () => {
      away = document.hidden
      tick()
    }

    document.addEventListener('visibilitychange', visibility)

    function reflow() {
      resize()

      if (still)
        paint(0)
    }

    const resized = new ResizeObserver(reflow)

    resized.observe(node)
    window.addEventListener('resize', reflow)

    refresh = () => {
      readAccent()

      if (still)
        paint(0)
    }

    return () => {
      refresh = undefined
      run(false)
      unhold()
      resized.disconnect()
      window.removeEventListener('resize', reflow)
      document.removeEventListener('visibilitychange', visibility)
    }
  })

  // The theme decides which amber the lit dots are. A running field picks the
  // new one up on its next frame, a still one has to be told to repaint.
  $effect(() => {
    void theme.current

    refresh?.()
  })
</script>

<!-- Fixed behind the page. The article panel is a later sibling, so it
     slides over this the way it would a scene. -->
<div class="rx-hold" bind:this={layer} aria-hidden="true">
  <canvas bind:this={canvas}></canvas>
</div>

<style lang="scss">
  .rx-hold {
    --hold: 1;

    position: fixed;
    inset: 0;
    // inset alone follows a phone's browser chrome, and the canvas clears on
    // every resize, so the field would flicker as the toolbar slides away
    height: 100lvh;
    z-index: -1;
    pointer-events: none;
    opacity: var(--hold, 1);
  }

  // The dim field itself, faded out at both ends so it never meets the bar
  // above or the article below as a hard edge
  .rx-hold::before {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--rx-dots);
    mask-image: linear-gradient(to bottom, transparent, #000 16%, #000 72%, transparent);
  }

  // The accent glow behind the window, on a layer of its own so it can
  // breathe without dragging the dots around with it
  .rx-hold::after {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 60% 45% at 50% 46%, color-mix(in srgb, var(--rx-accent) 16%, transparent), transparent 70%);
    animation: rx-breathe 23s ease-in-out infinite;
  }

  // Same box and the same fade as the field behind it, so the lit dots sit
  // exactly on the dim ones
  canvas {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    mask-image: linear-gradient(to bottom, transparent, #000 16%, #000 72%, transparent);
  }

  @keyframes rx-breathe {
    50% {
      opacity: 0.68;
      scale: 1.07;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rx-hold::after {
      animation: none;
    }
  }
</style>
