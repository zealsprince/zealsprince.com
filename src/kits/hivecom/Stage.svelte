<script lang="ts">
  import type { StageProps } from '$/lib/kits'
  import type { LandingGlobe } from './globe'
  import type { Disc, Orbit, Satellite } from './globe/satellites'
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { onMount, tick } from 'svelte'
  import Backdrop from './Backdrop.svelte'

  interface Card {
    title: string
    text: string
    /** Heading text of the section it belongs to, the intro when left out */
    section?: string
  }

  const { frontmatter }: StageProps = $props()

  // Six slow orbits, each its own size, plane and speed. Phases put three on
  // each side of the globe, which is where they stay without motion.
  const ORBITS: Orbit[] = [
    { radius: 1.16, tilt: -0.38, roll: 0.22, speed: 0.07, phase: 0.35 },
    { radius: 1.26, tilt: -0.5, roll: -0.3, speed: -0.05, phase: Math.PI - 0.35 },
    { radius: 1.34, tilt: -0.24, roll: 0.1, speed: 0.055, phase: 0.75 },
    { radius: 1.2, tilt: -0.58, roll: -0.12, speed: 0.085, phase: Math.PI - 0.8 },
    { radius: 1.4, tilt: -0.3, roll: -0.42, speed: -0.045, phase: 0.1 },
    { radius: 1.3, tilt: -0.44, roll: 0.38, speed: 0.06, phase: Math.PI - 0.1 },
  ]

  // Below this the orbits are squeezed and the open card docks at the bottom
  const NARROW = 640
  const NARROW_SPREAD = 0.625
  // Gap between a satellite and the card it opens
  const LEADER = 44
  const LEAVE_DELAY = 250
  // Under reduced motion the globe renders this long, so the arcs in flight
  // are visible, then stops. An opened satellite gets a flight's worth again.
  const SETTLE_MS = 2500
  const FLIGHT_MS = 4500

  const cards: Card[] = $derived((frontmatter.satellites ?? []).slice(0, ORBITS.length))

  let planet: HTMLDivElement | undefined = $state()
  let globeEl: HTMLDivElement | undefined = $state()
  let orbitCanvas: HTMLCanvasElement | undefined = $state()
  let shader: HTMLCanvasElement | undefined = $state()
  let sky: HTMLDivElement | undefined = $state()
  let leader: SVGLineElement | undefined = $state()
  let globeVisible = $state(false)
  let nebulaLit = $state(false)
  let skyWidth = $state(0)

  let satellites: { activate: (index: number, front?: boolean) => void, release: () => void } | undefined = $state()

  const buttons: HTMLButtonElement[] = $state([])
  const cardEls: HTMLDivElement[] = $state([])

  const docked = $derived(skyWidth > 0 && skyWidth < NARROW)

  // Hover previews, keyboard focus swings it round to the front, a click or
  // tap pins it
  let hovered: number | null = $state(null)
  let focused: number | null = $state(null)
  let pinned: number | null = $state(null)

  const active = $derived(focused ?? hovered ?? pinned)

  let leaveTimer = 0
  let reduced = false
  let held = false
  let background: { setPaused: (paused: boolean) => void, destroy: () => void } | undefined
  let disc: Disc = { cx: 0, cy: 0, radius: 0 }
  let area = { top: 0, bottom: 0, left: 0, right: 0 }
  let cardSize = { w: 0, h: 0 }
  let latest: Satellite[] = []

  // Where a card may go: inside the shell's stage cell, clear of the bar
  // above and the title below
  function measure() {
    const cell = sky?.parentElement
    if (!sky || !cell)
      return

    const skyBox = sky.getBoundingClientRect()
    const cellBox = cell.getBoundingClientRect()
    const padding = Number.parseFloat(getComputedStyle(cell).paddingTop) || 0

    area = {
      top: cellBox.top - skyBox.top + padding,
      bottom: cellBox.bottom - skyBox.top,
      left: 16,
      right: skyBox.width - 16,
    }
  }

  // ── Cards ──
  function placeCard(index: number, satellite: Satellite) {
    const el = cardEls[index]
    if (!el || !leader)
      return

    const { w, h } = cardSize
    const { x, y } = satellite

    let left: number
    let top: number

    if (docked) {
      left = area.left
      top = area.bottom - h - 8
    }
    else {
      const dx = x - disc.cx
      const dy = y - disc.cy
      const length = Math.hypot(dx, dy) || 1
      const ux = dx / length
      const uy = dy / length
      const ax = x + ux * LEADER
      const ay = y + uy * LEADER

      // Out past the satellite, away from the globe
      if (Math.abs(uy) > 0.75) {
        left = ax - w / 2
        top = uy > 0 ? ay : ay - h
      }
      else {
        left = ux >= 0 ? ax : ax - w
        top = ay - h / 2
      }

      left = Math.min(Math.max(left, area.left), area.right - w)
      top = Math.min(Math.max(top, area.top), area.bottom - h)
    }

    el.style.translate = `${left}px ${top}px`

    // The leader runs to the nearest point on the card's edge
    leader.setAttribute('x1', `${x}`)
    leader.setAttribute('y1', `${y}`)
    leader.setAttribute('x2', `${Math.min(Math.max(x, left), left + w)}`)
    leader.setAttribute('y2', `${Math.min(Math.max(y, top), top + h)}`)
  }

  function frame(next: Satellite[], nextDisc: Disc) {
    latest = next
    disc = nextDisc

    for (let s = 0; s < next.length; s++) {
      const button = buttons[s]
      if (!button)
        continue

      button.style.translate = `${next[s].x}px ${next[s].y}px`
      button.dataset.side = next[s].side
    }

    if (active !== null && next[active])
      placeCard(active, next[active])
  }

  $effect(() => {
    if (!satellites)
      return

    if (active === null) {
      satellites.release()
      return
    }

    const index = active
    const front = index === focused

    satellites.activate(index, front)

    // The card has to be laid out at its open width before it can be placed
    tick().then(() => {
      const el = cardEls[index]
      if (!el)
        return

      measure()
      cardSize = { w: el.offsetWidth, h: el.offsetHeight }

      if (latest[index])
        placeCard(index, latest[index])
    })
  })

  // ── Interaction ──
  function cancelLeave() {
    window.clearTimeout(leaveTimer)
  }

  function enter(event: PointerEvent, index: number) {
    if (event.pointerType !== 'mouse')
      return

    cancelLeave()
    hovered = index
  }

  // A short grace period, so the pointer can cross the gap to the card
  function leave(event: PointerEvent) {
    if (event.pointerType !== 'mouse')
      return

    cancelLeave()
    leaveTimer = window.setTimeout(() => hovered = null, LEAVE_DELAY)
  }

  // Only keyboard focus counts. Focus swings the satellite round to the
  // front, and when a mouse press on the card's link did that too, the card
  // slid out from under the pointer before the click landed, so the orb
  // moved and the page never did. A tap focuses the button as well, and
  // that should not hold a card open after the tap unpins it.
  function focusin(event: FocusEvent, index: number) {
    const target = event.target as HTMLElement

    if (target.matches(':focus-visible'))
      focused = index
  }

  function focusout(event: FocusEvent) {
    const next = event.relatedTarget as Node | null
    const group = event.currentTarget as HTMLElement

    if (!next || !group.contains(next))
      focused = null
  }

  function toggle(index: number) {
    pinned = pinned === index ? null : index
  }

  function keydown(event: KeyboardEvent) {
    if (event.key !== 'Escape')
      return

    cancelLeave()
    pinned = null
    focused = null
    hovered = null
  }

  // The headings carry no ids, so the card finds its section by its text
  function jump(event: MouseEvent, section: string | undefined) {
    const heading = section
      ? [...document.querySelectorAll('#content h2')].find(h2 => h2.textContent?.trim() === section)
      : document.getElementById('content')

    if (!heading)
      return

    event.preventDefault()
    heading.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }

  // Once the nebula is down to the level it holds at, there is nothing left
  // to animate: the canvas keeps its last frame, which is all the hold needs
  function holding(next: boolean) {
    held = next
    background?.setPaused(reduced || held)
  }

  // ── Mount ──
  onMount(() => {
    if (!globeEl || !planet || !orbitCanvas || !sky)
      return

    reduced = prefersReducedMotion()

    const cleanups: (() => void)[] = []

    let landing: LandingGlobe | undefined
    let stopped = false
    let settle = 0

    function outside(event: PointerEvent) {
      if (!(event.target as Element).closest('.sat'))
        pinned = null
    }

    window.addEventListener('pointerdown', outside)
    cleanups.push(() => window.removeEventListener('pointerdown', outside))

    // The ghost dissolves if the globe never comes up
    const ghostFallback = window.setTimeout(() => globeVisible = true, 8000)

    cleanups.push(() => window.clearTimeout(ghostFallback))

    // globe.gl and three only exist in the browser, and only this page wants
    // them, so they load here
    void (async () => {
      const [{ mountLandingGlobe }, { mountBackground }, { mountSatellites }, { setThemeScope }] = await Promise.all([
        import('./globe'),
        import('./globe/background'),
        import('./globe/satellites'),
        import('./globe/theme'),
      ])

      if (stopped || !globeEl || !planet || !orbitCanvas || !shader)
        return

      setThemeScope(planet)
      cleanups.push(() => setThemeScope(null))

      background = mountBackground(shader, { speed: 1, paused: reduced })
      nebulaLit = true
      landing = mountLandingGlobe(globeEl)
      holding(held)

      let instance: Awaited<LandingGlobe['ready']>

      try {
        instance = await landing.ready
      }
      catch (error) {
        console.error('Error initializing globe:', error)
        return
      }

      if (stopped)
        return

      window.clearTimeout(ghostFallback)
      globeVisible = true

      const current = landing

      // hivecom.net spins regardless. Here the spin and the flights stop for
      // reduced motion once the first arcs are up.
      if (reduced) {
        instance.controls().autoRotate = false
        settle = window.setTimeout(() => current.pause(), SETTLE_MS)
      }

      const orbiting = mountSatellites(instance, orbitCanvas, {
        orbits: ORBITS.slice(0, cards.length),
        spread: () => (skyWidth > 0 && skyWidth < NARROW ? NARROW_SPREAD : 1),
        reduced,
        fire: (lat, lng) => {
          current.fireFrom(lat, lng)

          if (reduced) {
            window.clearTimeout(settle)
            current.resume()
            settle = window.setTimeout(() => current.pause(), FLIGHT_MS)
          }
        },
        onFrame: frame,
      })

      cleanups.push(() => orbiting.stop())

      // Follows the globe's own visibility parking
      const watcher = new IntersectionObserver(([entry]) => {
        if (entry?.isIntersecting)
          orbiting.play()
        else
          orbiting.pause()
      }, { rootMargin: '100px 0px' })

      watcher.observe(globeEl)
      cleanups.push(() => watcher.disconnect())

      measure()
      satellites = orbiting
    })()

    return () => {
      stopped = true
      cancelLeave()
      window.clearTimeout(settle)
      cleanups.forEach(cleanup => cleanup())
      landing?.destroy()
      background?.destroy()
    }
  })
</script>

<Backdrop bind:shader onhold={holding} lit={nebulaLit} />

<!-- Positioned against the hero itself rather than the stage cell, so the
     globe fills the hero the way LandingHeroGlobe fills hivecom.net's -->
<div class="hc-stage" class:docked class:orbiting={satellites !== undefined} bind:this={sky} bind:clientWidth={skyWidth}>
  <div class="planet" bind:this={planet}>
    <div class="ghost" class:faded={globeVisible} aria-hidden="true"></div>
    <div class="globe" class:visible={globeVisible} bind:this={globeEl} aria-hidden="true"></div>
  </div>

  <canvas class="orbits" bind:this={orbitCanvas} aria-hidden="true"></canvas>

  <svg class="leader" class:on={active !== null} aria-hidden="true">
    <line bind:this={leader} />
  </svg>

  {#each cards as card, index (card.title)}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="sat"
      onfocusin={event => focusin(event, index)}
      onfocusout={focusout}
      onkeydown={keydown}
    >
      <button
        bind:this={buttons[index]}
        type="button"
        class="satellite"
        class:on={active === index}
        data-side="hidden"
        aria-expanded={active === index}
        aria-controls="hc-sat-{index}"
        aria-describedby="hc-sat-{index}"
        onpointerenter={event => enter(event, index)}
        onpointerleave={leave}
        onclick={() => toggle(index)}
      >
        <span class="point" aria-hidden="true"></span>
        <span class="sr-only">{card.title}</span>
      </button>

      <div
        bind:this={cardEls[index]}
        id="hc-sat-{index}"
        class="card"
        class:on={active === index}
        onpointerenter={event => enter(event, index)}
        onpointerleave={leave}
      >
        <strong class="title">{card.title}</strong>
        <p>{card.text}</p>
        <a href="#content" onclick={event => jump(event, card.section)}>
          {card.section ? `More in ${card.section}` : 'Read on'}
        </a>
      </div>
    </div>
  {/each}
</div>

<style lang="scss">
  // hivecom.net's own theme tokens, as @dolanske/vui and its index.scss set
  // them. The globe and the shader read these through setThemeScope, since
  // this site's root uses some of the same names for its own palette.
  .planet {
    --dark-color-accent: #a7fc2f;
    --light-color-accent: #69883e;
    --dark-color-bg-accent-raised: oklch(from var(--dark-color-accent) 0.48 calc(c * 0.85) h / 0.6);
    --light-color-bg-accent-raised: oklch(from var(--light-color-accent) 0.82 calc(c * 0.75) h / 0.85);

    --color-bg: #111111;
    --color-accent: var(--dark-color-accent);
    --color-bg-accent-raised: var(--dark-color-bg-accent-raised);
    --color-text: #ffffff;
    --color-border: #282828;
    --color-border-strong: #363636;
  }

  .hc-stage {
    --globe-arc: #a7fc2f;
    // The satellites are white, not lime: lime is what the arcs and rings
    // are, and a lime dot crossing them could not be picked out
    --hc-orb: #ffffff;
    --card-surface: rgba(17, 17, 17, 0.82);
  }

  :global(:root.light) {
    .planet {
      --color-bg: #eeeeee;
      --color-accent: var(--light-color-accent);
      --color-bg-accent-raised: var(--light-color-bg-accent-raised);
      --color-text: #000000;
      --color-border: #c8c8c8;
      --color-border-strong: #989898;
    }

    .hc-stage {
      --globe-arc: #69883e;
      --hc-orb: #1a1a1a;
      --card-surface: rgba(238, 238, 238, 0.88);
    }
  }

  // ── Globe ──
  // The hero is the containing block: the shell's stage cell is not
  // positioned. Same box as hivecom.net's hero, so the camera frames the
  // globe the same way.
  .hc-stage {
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
  }

  .planet {
    position: absolute;
    inset: 0;
  }

  // Stand-in disc matching the planet's on-screen size and position. globe.gl
  // centres the globe, and at altitude 1.9 with a 50deg vertical fov it spans
  // ~79% of the container height.
  .ghost {
    position: absolute;
    inset: 0;
    overflow: hidden;
    opacity: 1;
    transition: opacity 1800ms ease;
    will-change: opacity;

    &.faded {
      opacity: 0;
    }

    // The disc is in the first paint, so it comes up instead of being
    // there. On the disc and not on the ghost: an animation on the ghost's
    // own opacity would hide the change to `faded` from its transition, and
    // the ghost would cut out when the animation ended.
    :global(.reveal) &::after {
      animation: ghost-in 0.9s ease-out backwards;
    }

    &::after {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      height: 79%;
      aspect-ratio: 1;
      transform: translate(-50%, -50%);
      border-radius: 50%;
      // Shaded like the real planet: globe.gl's default directional light comes
      // from above, so the top rim catches light and the body falls into shadow.
      background:
        radial-gradient(
          circle at 50% -35%,
          color-mix(in srgb, var(--color-border) 65%, transparent) 35%,
          transparent 70%
        ),
        color-mix(in srgb, var(--color-bg) 88%, var(--color-border));
    }
  }

  @keyframes ghost-in {
    from { opacity: 0; }
  }

  .globe {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: auto;
    opacity: 0;
    // Long fade so the planet resolves out of the blurred ghost behind it
    transition: opacity 1400ms ease;

    // The canvas stops dead at the hero's bottom edge while bloom puts real light
    // against it, which draws a straight line at the section boundary. Fade the layer
    // out over the last slice, eased because a linear ramp leaves a visible corner.
    --hero-globe-fade: linear-gradient(
      to bottom,
      #000 0%,
      #000 90%,
      rgba(0, 0, 0, 0.82) 94%,
      rgba(0, 0, 0, 0.4) 97.5%,
      transparent 100%
    );

    -webkit-mask-image: var(--hero-globe-fade);
    mask-image: var(--hero-globe-fade);

    &.visible {
      opacity: 0.95;
    }
  }

  .orbits {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  // The satellites mount the moment the globe is ready, while the planet is
  // still fading up out of its ghost. They come up with it instead of
  // appearing whole on a globe that is barely there.
  .orbits,
  .sat {
    opacity: 0;
    transition: opacity 1400ms ease;
  }

  .orbiting .orbits,
  .orbiting .sat {
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .orbits,
    .sat {
      transition: none;
    }
  }

  // ── Satellites ──
  .satellite {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    margin: -1.375rem 0 0 -1.375rem;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: none;
    color: var(--hc-orb);
    cursor: pointer;
    pointer-events: auto;
    transition: opacity 0.3s ease;

    // Hidden until the globe has placed it
    opacity: 0;

    .point {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: currentColor;
      box-shadow:
        0 0 0 3px color-mix(in srgb, currentColor 18%, transparent),
        0 0 10px currentColor;
      transition: scale 0.2s ease;
    }

    // A slow ring off each one so they read as something to poke
    &::after {
      content: '';
      position: absolute;
      inset: 0.9rem;
      border: 1px solid currentColor;
      border-radius: 50%;
      opacity: 0;
      animation: beacon 3.2s ease-out infinite;
      pointer-events: none;
    }

    &:global([data-side='front']) {
      opacity: 1;
    }

    // Past the limb it shows dimmed, behind the disc it is gone but stays
    // in the tab order, and focusing it swings it round to the front
    &:global([data-side='back']) {
      opacity: 0.4;
    }

    &[data-side='hidden'] {
      opacity: 0.08;
      pointer-events: none;
    }

    &:hover .point,
    &.on .point {
      scale: 1.7;
    }

    &.on {
      opacity: 1;
    }

    &:focus-visible {
      outline: 1px solid var(--globe-arc);
      outline-offset: -0.5rem;
    }
  }

  @keyframes beacon {
    0% {
      opacity: 0.8;
      scale: 0.4;
    }

    70%,
    100% {
      opacity: 0;
      scale: 1.8;
    }
  }

  .leader {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    opacity: 0;
    transition: opacity 0.2s ease;

    &.on {
      opacity: 1;
    }

    line {
      stroke: var(--globe-arc);
      stroke-width: 1;
    }
  }

  // ── Cards ──
  .card {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 2;
    display: grid;
    gap: 0.35rem;
    width: min(18rem, calc(100vw - 32px));
    padding: 0.85rem 1rem 0.9rem;
    background:
      linear-gradient(var(--globe-arc), var(--globe-arc)) top 4px left 4px / 10px 2px no-repeat,
      linear-gradient(var(--globe-arc), var(--globe-arc)) top 4px left 4px / 2px 10px no-repeat,
      linear-gradient(var(--globe-arc), var(--globe-arc)) top 4px right 4px / 10px 2px no-repeat,
      linear-gradient(var(--globe-arc), var(--globe-arc)) top 4px right 4px / 2px 10px no-repeat,
      linear-gradient(var(--globe-arc), var(--globe-arc)) bottom 4px left 4px / 10px 2px no-repeat,
      linear-gradient(var(--globe-arc), var(--globe-arc)) bottom 4px left 4px / 2px 10px no-repeat,
      linear-gradient(var(--globe-arc), var(--globe-arc)) bottom 4px right 4px / 10px 2px no-repeat,
      linear-gradient(var(--globe-arc), var(--globe-arc)) bottom 4px right 4px / 2px 10px no-repeat,
      var(--card-surface);
    backdrop-filter: blur(10px);
    visibility: hidden;
    opacity: 0;
    transition:
      opacity 0.2s ease,
      visibility 0s linear 0.2s;

    &.on {
      visibility: visible;
      opacity: 1;
      pointer-events: auto;
      transition: opacity 0.2s ease;
    }

    p {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.5;
      color: var(--color-text);
      text-align: start;
    }

    a {
      width: fit-content;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--globe-arc);
    }
  }

  .docked .card {
    width: calc(100% - 32px);
  }

  .title {
    font-size: 1.05rem;
    font-weight: 650;
    line-height: 1.25;
    color: var(--color-primary);
  }

  @media (prefers-reduced-motion: reduce) {
    .satellite::after {
      animation: none;
    }

    .card,
    .card.on,
    .satellite,
    .satellite .point,
    .leader,
    .globe,
    .ghost {
      transition: none;
    }
  }
</style>
