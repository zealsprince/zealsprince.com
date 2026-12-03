<script lang="ts">
  import { arrived as pageArrived } from '$/lib/client/arrival'
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { onMount } from 'svelte'

  // The catlinman.com logo with its metal lighting, carried over from that
  // site's Logo.svelte. Light falls from wherever the pointer is.

  interface Props {
    /** Turns the hover tilt and bloom on from outside, for focus and taps */
    lit?: boolean
    /** Called once the art is decoded and the logo starts to show */
    onarrive?: () => void
  }

  const { lit = false, onarrive }: Props = $props()

  // The same file the styles below draw, loaded here first so the opening
  // starts on a decoded image instead of fading in an empty box
  const ART = '/img/catlinman/logo.webp'

  // Where the light settles with no pointer to follow: up and to the left,
  // where the art is palest anyway
  const REST = { x: -0.4, y: -0.5 }

  const TILT = 4
  const LIFT = 0.01
  const LIGHT_FOLLOW = 5
  const HOVER_FOLLOW = 2.5

  // The opening: the light starts on the far side and crosses the metal to
  // where it rests, slower than it follows a pointer, while the logo comes
  // up out of a blur. If the art hasn't decoded by ARRIVE_BY it opens anyway.
  const OPEN_FROM = { x: 0.9, y: 0.85 }
  const OPEN_FOLLOW = 1.5
  const OPEN_MS = 2200
  const ARRIVE_BY = 2500

  let root: HTMLElement
  let art: HTMLElement

  // Light position across the circle, -1 to 1 on each axis, how much the
  // hover tilt is on, and the overall light level, which comes up with the
  // opening
  const target = { x: REST.x, y: REST.y, hover: 0, light: 0 }
  const current = { x: REST.x, y: REST.y, hover: 0, light: 0 }

  let raf = 0
  let last = 0
  let angle = 0
  let hovered = false
  let onScreen = false
  let reduced = false
  let arrived = $state(false)
  let openUntil = 0

  function render() {
    const tilt = current.hover * TILT
    const rx = -current.y * tilt
    const ry = current.x * tilt

    art.style.transform = `perspective(1600px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) scale(${(1 + current.hover * LIFT).toFixed(4)})`
    art.style.setProperty('--light-x', current.x.toFixed(4))
    art.style.setProperty('--light-y', current.y.toFixed(4))
    art.style.setProperty('--light', current.light.toFixed(4))
    art.style.setProperty('--hover', current.hover.toFixed(4))

    // Right at the centre the direction is noise, so it holds the last one
    const distance = Math.min(1, Math.hypot(current.x, current.y))

    if (distance > 0.02)
      angle = Math.atan2(current.y, current.x) * 180 / Math.PI

    art.style.setProperty('--angle', `${angle.toFixed(2)}deg`)
    art.style.setProperty('--distance', distance.toFixed(4))
  }

  function tick(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000)
    const light = 1 - Math.exp(-(now < openUntil ? OPEN_FOLLOW : LIGHT_FOLLOW) * dt)
    const hover = 1 - Math.exp(-HOVER_FOLLOW * dt)

    last = now

    current.x += (target.x - current.x) * light
    current.y += (target.y - current.y) * light
    current.hover += (target.hover - current.hover) * hover
    current.light += (target.light - current.light) * hover

    render()

    // Park the loop once it has caught up, the next pointer event restarts it
    const settled = Math.abs(target.x - current.x) < 0.001
      && Math.abs(target.y - current.y) < 0.001
      && Math.abs(target.hover - current.hover) < 0.001
      && Math.abs(target.light - current.light) < 0.001

    raf = settled ? 0 : requestAnimationFrame(tick)
  }

  function follow() {
    if (reduced) {
      Object.assign(current, target)
      render()

      return
    }

    if (raf)
      return

    last = performance.now()
    raf = requestAnimationFrame(tick)
  }

  /** Points the light at a spot on the page, past the rim it comes from that side */
  function aim(clientX: number, clientY: number) {
    const rect = art.getBoundingClientRect()
    const r = rect.width / 2

    let x = (clientX - rect.left - r) / r
    let y = (clientY - rect.top - r) / r
    const d = Math.hypot(x, y)

    if (d > 1) {
      x /= d
      y /= d
    }

    target.x = x
    target.y = y
    follow()
  }

  // Touch would need a held finger to steer, which fights scrolling, so a tap
  // aims it once instead. Reduced motion keeps the light where it rests.
  function onWindowMove(event: PointerEvent) {
    if (onScreen && !reduced && event.pointerType !== 'touch')
      aim(event.clientX, event.clientY)
  }

  function onPointerDown(event: PointerEvent) {
    if (!reduced)
      aim(event.clientX, event.clientY)
  }

  function syncHover() {
    target.hover = hovered || lit ? 1 : 0
    follow()
  }

  $effect(() => {
    void lit

    if (art)
      syncHover()
  })

  onMount(() => {
    reduced = prefersReducedMotion()

    const observer = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting))

    observer.observe(root)
    window.addEventListener('pointermove', onWindowMove)
    render()

    function arrive() {
      if (arrived)
        return

      arrived = true
      target.light = 1
      onarrive?.()

      if (!reduced) {
        Object.assign(current, OPEN_FROM)
        openUntil = performance.now() + OPEN_MS
      }

      follow()
    }

    const image = new Image()
    const fallback = window.setTimeout(arrive, ARRIVE_BY)

    image.src = ART
    Promise.all([image.decode().catch(() => {}), pageArrived()]).then(arrive)

    return () => {
      clearTimeout(fallback)
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('pointermove', onWindowMove)
    }
  })
</script>

<div
  class="logo"
  class:arrived
  role="presentation"
  bind:this={root}
  onpointerdown={onPointerDown}
  onpointerenter={(event) => {
    hovered = event.pointerType !== 'touch'
    syncHover()
  }}
  onpointerleave={() => {
    hovered = false
    syncHover()
  }}
>
  <div class="art" bind:this={art}>
    <div class="layer glow"></div>
    <div class="layer rim"></div>
    <div class="layer shine"></div>
    <div class="bloom"></div>
  </div>
</div>

<style lang="scss">
  $art: url('/img/catlinman/logo.webp');

  .logo {
    position: relative;
    width: 100%;
    aspect-ratio: 1;
    container-type: size;
  }

  // Hidden until the art has arrived, then up out of a blur. Only when
  // app.html stamped `reveal`, so without scripts or with reduced motion the
  // logo is simply there.
  :global(.reveal) .logo {
    opacity: 0;
    scale: 0.93;
    filter: blur(18px);
    transition:
      opacity 1.3s ease-out,
      scale 2s cubic-bezier(0.16, 1, 0.3, 1),
      filter 1.5s ease-out;

    &.arrived {
      opacity: 1;
      scale: 1;
      filter: none;
    }
  }

  // Isolated so the light layers only blend with the art. The art is a circle
  // drawn at the box's shorter side and centred a touch low.
  .art {
    --light-x: 0;
    --light-y: 0;
    --light: 0;
    --hover: 0;
    --angle: 0deg;
    --distance: 0;
    --size: min(100cqw, 100cqh);
    --r: calc(var(--size) * 0.42);
    --cx: 50%;
    --cy: calc(50% + var(--size) * 0.01);

    position: absolute;
    inset: 0;
    isolation: isolate;
    background: $art center / contain no-repeat;
  }

  // The art is pale gold and white, which melts into the light page, so on
  // light it goes to a flat black mark instead. brightness(0) keeps the alpha
  // and takes everything else to zero, the light layers under it included, so
  // the glints only play on dark.
  :global(:root.light) .art {
    filter: brightness(0);
  }

  .layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: var(--light);
    -webkit-mask: $art center / contain no-repeat;
    mask: $art center / contain no-repeat;
    mix-blend-mode: screen;
  }

  // Every layer only adds pale gold light, so the art keeps its colours and
  // the far side reads darker just by getting less of it
  .glow {
    background: radial-gradient(
      circle calc(var(--r) * 1.1) at calc(var(--cx) + var(--light-x) * var(--r) * 0.5) calc(var(--cy) + var(--light-y) * var(--r) * 0.5),
      rgba(255, 238, 195, 0.3) 0%,
      rgba(255, 238, 195, 0.12) 45%,
      rgba(255, 238, 195, 0) 100%
    );
  }

  .rim {
    background: radial-gradient(
      circle var(--r) at var(--cx) var(--cy),
      rgba(255, 244, 215, 0) 72%,
      rgba(255, 244, 215, 0.55) 92%,
      rgba(255, 244, 215, 0) 100%
    );
    opacity: calc(var(--light) * var(--distance));
    -webkit-mask:
      $art center / contain no-repeat,
      linear-gradient(calc(var(--angle) + 90deg), transparent 45%, black 100%);
    -webkit-mask-composite: source-in;
    mask:
      $art center / contain no-repeat,
      linear-gradient(calc(var(--angle) + 90deg), transparent 45%, black 100%);
    mask-composite: intersect;
  }

  .shine {
    background: radial-gradient(
      circle calc(var(--r) * 0.35) at calc(var(--cx) + var(--light-x) * var(--r) * 0.45) calc(var(--cy) + var(--light-y) * var(--r) * 0.45),
      rgba(255, 250, 235, 0.5) 0%,
      rgba(255, 250, 235, 0.15) 45%,
      rgba(255, 250, 235, 0) 100%
    );
  }

  // A blurred, brightened copy of the art that bleeds past the rim on the lit
  // side. Faint at rest, it swells while hovered.
  .bloom {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: $art center / contain no-repeat;
    filter: blur(calc(var(--size) * 0.03)) brightness(1.8) saturate(1.2);
    mix-blend-mode: screen;
    opacity: calc(var(--light) * (0.25 + var(--hover) * 0.5));
    -webkit-mask: radial-gradient(
      circle calc(var(--r) * 0.9) at calc(var(--cx) + var(--light-x) * var(--r) * 0.6) calc(var(--cy) + var(--light-y) * var(--r) * 0.6),
      black 0%,
      rgba(0, 0, 0, 0.35) 50%,
      transparent 100%
    );
    mask: radial-gradient(
      circle calc(var(--r) * 0.9) at calc(var(--cx) + var(--light-x) * var(--r) * 0.6) calc(var(--cy) + var(--light-y) * var(--r) * 0.6),
      black 0%,
      rgba(0, 0, 0, 0.35) 50%,
      transparent 100%
    );
  }
</style>
