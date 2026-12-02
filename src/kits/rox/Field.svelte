<script lang="ts">
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { theme } from '$/lib/client/theme.svelte'
  import { onMount } from 'svelte'

  /**
   * The dot field behind rox.music's hero window, with something moving
   * through it. kit.scss paints the field itself, every dot the same dim
   * grey, and this lights the ones a slow swell is passing over. Nothing
   * here moves a dot: the grid is the one kit.scss drew, so the two have to
   * agree on the 8px step and on where the first dot sits.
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

  const TAU = Math.PI * 2

  let canvas: HTMLCanvasElement | undefined = $state()

  /** Set on mount, so the theme watcher below can reach the live canvas */
  let refresh: (() => void) | undefined

  onMount(() => {
    if (!canvas)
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

    // Nothing to draw while the hero is off screen or the tab is in the
    // background
    const seen = new IntersectionObserver(([entry]) => run(entry.isIntersecting && !document.hidden))

    seen.observe(node)

    const hidden = () => run(!document.hidden)

    document.addEventListener('visibilitychange', hidden)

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
      seen.disconnect()
      resized.disconnect()
      window.removeEventListener('resize', reflow)
      document.removeEventListener('visibilitychange', hidden)
    }
  })

  // The theme decides which amber the lit dots are. A running field picks the
  // new one up on its next frame, a still one has to be told to repaint.
  $effect(() => {
    void theme.current

    refresh?.()
  })
</script>

<canvas class="rx-field-live" bind:this={canvas} aria-hidden="true"></canvas>

<style lang="scss">
  // The hero is the containing block: the shell's stage cell is not
  // positioned. Same box and the same fade as the dot field in kit.scss, so
  // the lit dots sit exactly on the dim ones.
  .rx-field-live {
    position: absolute;
    inset: 0;
    z-index: -1;
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
    mask-image: linear-gradient(to bottom, transparent, #000 16%, #000 72%, transparent);
  }
</style>
