<script lang="ts">
  import type { StageProps } from '$/lib/kits'
  import { arrived } from '$/lib/client/arrival'
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { theme } from '$/lib/client/theme.svelte'
  import { onMount } from 'svelte'
  import Field from './Field.svelte'

  const { frontmatter }: StageProps = $props()

  /**
   * The Default workspace shot cut along the dock's own seams, the way the
   * rox.music landing page does it: the bar and search, the art column, the
   * playlist and the playback stack. Seams are in the 1416x876 original, and
   * both vendored shots keep its aspect, so they hold as percentages. A
   * reshoot at another layout needs these measured again.
   */
  const SHOT = { width: 1416, height: 876 }
  const SEAM = { column: 596, search: 71, playback: 595 }

  // Wording from rox.music's feature copy and rox's docs/01-product, cut to a line
  const CUTS = [
    {
      x: 0,
      y: 0,
      w: SHOT.width,
      h: SEAM.search,
      dx: 0,
      dy: -3,
      z: 40,
      name: 'Bar and search',
      line: 'Track info, transport and the library search in one strip. Startup, scrolling and search all stay quick.',
    },
    {
      x: 0,
      y: SEAM.search + 2,
      w: SEAM.column,
      h: SEAM.playback - SEAM.search - 2,
      dx: -3.5,
      dy: 0.5,
      z: 90,
      name: 'Art, biography, lyrics',
      line: 'Cover flow over an album grid, with biography, filter, lyrics and metadata a tab away. Any panel pops out into its own window.',
    },
    {
      x: SEAM.column + 2,
      y: SEAM.search + 2,
      w: SHOT.width - SEAM.column - 2,
      h: SEAM.playback - SEAM.search - 2,
      dx: 3,
      dy: -1,
      z: 60,
      name: 'Playlists',
      line: 'Favourites, drag reorder, and smart playlists that re-run a saved query rather than hold a snapshot.',
    },
    {
      x: 0,
      y: SEAM.playback + 2,
      w: SHOT.width,
      h: SHOT.height - SEAM.playback - 2,
      dx: 1.5,
      dy: 3.5,
      z: 120,
      name: 'Seek, spectrum and waveform',
      line: 'One gapless stream, with shuffle, repeat, play-next and A-B repeat. Bookmarks sit on the seek strip.',
    },
  ]

  // A phone is taller than the window is wide, and the whole shot across it
  // is too small to read. There the window comes apart for good: the four
  // pieces stack, each at the full width, with a sliver of air between.
  // Heights and tops are in widths of that column.
  const TALL_GAP = 0.02
  const TALL_DRIFT = [[0, -2], [-2.5, -0.5], [2.5, 0.5], [0, 2]]
  const TALL = CUTS.reduce((height, cut) => height + cut.h / cut.w, 0) + TALL_GAP * (CUTS.length - 1)

  let stacked = 0

  const PIECES = CUTS.map((piece, index) => {
    const tallHeight = piece.h / piece.w
    const tallTop = stacked

    stacked += tallHeight + TALL_GAP

    return {
      ...piece,
      left: (100 * piece.x) / SHOT.width,
      top: (100 * piece.y) / SHOT.height,
      width: (100 * piece.w) / SHOT.width,
      height: (100 * piece.h) / SHOT.height,
      tallTop: (100 * tallTop) / TALL,
      tallHeight: (100 * tallHeight) / TALL,
      tallDx: TALL_DRIFT[index][0],
      tallDy: TALL_DRIFT[index][1],
    }
  })

  let active: number | null = $state(null)
  let tilt = $state({ x: 0, y: 0 })

  // The opening, one move: the four pieces wait joined and out of sight for
  // the shot to decode, then fade up while they drift out to where they rest,
  // each a beat after the one before. The pointer is left out of it until
  // it is done, since a hover joins the pieces back up and the two would
  // fight. If the shot hasn't decoded by ARRIVE_BY it opens anyway.
  let opening: 'wait' | 'open' | null = $state('wait')

  const OPEN_MS = 1500
  const ARRIVE_BY = 2500

  // Has to match the query on .whole below, or the wait is on the wrong file
  const SHARP = '(min-resolution: 1.5dppx), (min-width: 100rem)'

  onMount(() => {
    const shot = new Image()
    let done = 0

    function arrive() {
      if (opening !== 'wait')
        return

      opening = 'open'
      done = window.setTimeout(() => (opening = null), OPEN_MS)
    }

    const fallback = window.setTimeout(arrive, ARRIVE_BY)

    // The same file the pieces draw as their background
    const size = window.matchMedia(SHARP).matches ? 2832 : 1416

    shot.src = `/img/rox/default-${theme.current}-${size}.webp`
    Promise.all([shot.decode().catch(() => {}), arrived()]).then(arrive)

    return () => {
      clearTimeout(fallback)
      clearTimeout(done)
    }
  })

  const piece = $derived(active === null ? null : PIECES[active])
  const label = $derived(frontmatter.heading ? `${frontmatter.heading} in its default workspace, in four pieces` : 'rox in its default workspace, in four pieces')

  // The pointer leans the whole stack a few degrees, so the depth reads
  function lean(event: PointerEvent) {
    if (opening || event.pointerType !== 'mouse' || prefersReducedMotion())
      return

    const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
    tilt = {
      x: ((event.clientX - box.left) / box.width - 0.5) * 2,
      y: ((event.clientY - box.top) / box.height - 0.5) * 2,
    }
  }

  // A mouse leaving the stage lets go of the piece it was over. A finger
  // lifting is the same event, and there the piece stays until a tap
  // elsewhere, so only the mouse counts.
  function rest(event: PointerEvent) {
    if (event.pointerType !== 'mouse')
      return

    tilt = { x: 0, y: 0 }
    active = null
  }

  let shot: HTMLElement | undefined = $state()

  // How much a tapped piece grows on a phone, to fill the screen's width.
  // Measured at the tap, since the stack's own width follows the hero's height.
  let grow = $state(1)

  // Kept clear of the screen's edges, both sides together. More than it
  // looks: coming forward toward the eye makes the piece a little larger again.
  const GROW_MARGIN = 36

  // Taps pick a piece, and a second tap on it puts it back. A mouse is
  // already over the piece it clicks, so there a click only ever picks.
  let byTouch = false

  function pick(index: number) {
    if (byTouch && active === index) {
      active = null

      return
    }

    if (shot)
      grow = Math.max(1, (window.innerWidth - GROW_MARGIN) / shot.clientWidth)

    active = index
  }

  // A tap anywhere off the pieces puts the stack back
  $effect(() => {
    if (active === null)
      return

    const away = (event: PointerEvent) => {
      if (!(event.target as Element).closest?.('.piece'))
        active = null
    }

    document.addEventListener('pointerdown', away)

    return () => document.removeEventListener('pointerdown', away)
  })

  function key(event: KeyboardEvent) {
    if (event.key === 'Escape')
      active = null
  }
</script>

<!-- The swell that moves through the hero's dot field, behind the window -->
<Field />

<div
  class="stage {opening ?? ''}"
  role="group"
  aria-label={label}
  onpointermove={lean}
  onpointerleave={rest}
  style:--tx={tilt.x}
  style:--ty={tilt.y}
  style:--tall={TALL}
  style:--grow={grow}
>
  <div class="depth">
    <div bind:this={shot} class="shot" class:joined={active !== null}>
      {#each PIECES as p, index (p.name)}
        <button
          type="button"
          class="piece"
          class:up={active === index}
          aria-pressed={active === index}
          aria-describedby={active === index ? 'rox-stage-line' : undefined}
          style:--wide-left="{p.left}%"
          style:--wide-top="{p.top}%"
          style:--wide-width="{p.width}%"
          style:--wide-height="{p.height}%"
          style:--wide-dx="{p.dx}cqw"
          style:--wide-dy="{p.dy}cqw"
          style:--tall-top="{p.tallTop}%"
          style:--tall-height="{p.tallHeight}%"
          style:--tall-dx="{p.tallDx}cqw"
          style:--tall-dy="{p.tallDy}cqw"
          style:--z="{p.z}px"
          style:--i={index}
          onpointerenter={event => event.pointerType === 'mouse' && !opening && (active = index)}
          onfocus={() => (active = index)}
          onblur={() => (active = null)}
          onpointerdown={event => (byTouch = event.pointerType !== 'mouse')}
          onclick={() => pick(index)}
          onkeydown={key}
        >
          <span class="sr-only">{p.name}</span>
          <span
            class="whole"
            aria-hidden="true"
            style:width="{(100 * SHOT.width) / p.w}%"
            style:height="{(100 * SHOT.height) / p.h}%"
            style:left="{(-100 * p.x) / p.w}%"
            style:top="{(-100 * p.y) / p.h}%"
          ></span>
        </button>
      {/each}
    </div>
  </div>

  <p class="caption" class:shown={piece} class:high={active !== null && active >= PIECES.length / 2} id="rox-stage-line" aria-live="polite">
    {#if piece}
      <strong>{piece.name}</strong>
      <span>{piece.line}</span>
    {/if}
  </p>
</div>

<style lang="scss">
  .stage {
    // Room under the shot for the caption, so naming a piece never moves it
    --caption: 4.75rem;

    display: flex;
    flex-direction: column;
    align-items: center;
    // The shot's aspect, less the padding round it, so shot and caption
    // together come in just under the stage height
    width: min(100%, max(18rem, calc((var(--stage-height) - var(--caption)) * 1.55)));
    max-width: 100%;
    max-height: var(--stage-height);
  }

  .depth {
    width: 100%;
    padding: 3% 4%;
    perspective: 1800px;
  }

  .shot {
    position: relative;
    width: 100%;
    aspect-ratio: 1416 / 876;
    container-type: inline-size;
    transform-style: preserve-3d;
    transform:
      rotateX(calc(9deg - var(--ty) * 5deg))
      rotateY(calc(-7deg + var(--tx) * 7deg));
    transition: transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);

    // Back together under the pointer, which is what says the pieces are one
    // window and not four pictures
    &.joined {
      transform:
        rotateX(calc(3deg - var(--ty) * 2deg))
        rotateY(calc(var(--tx) * 3deg));
    }
  }

  // No border on the piece: the offsets inside are percentages of it, and a
  // border would push the picture off its seam. The hairline is an outline.
  .piece {
    // Where it sits in the window, and how far it drifts out of it. The
    // phone rules at the end swap these for its place in the stack.
    --dx: var(--wide-dx);
    --dy: var(--wide-dy);

    position: absolute;
    left: var(--wide-left);
    top: var(--wide-top);
    width: var(--wide-width);
    height: var(--wide-height);
    display: block;
    margin: 0;
    padding: 0;
    border: 0;
    overflow: hidden;
    background: var(--rx-panel);
    outline: 1px solid var(--rx-border);
    outline-offset: -1px;
    cursor: pointer;
    transform: translate3d(var(--dx), var(--dy), var(--z));
    box-shadow:
      0 1px 2px rgb(0 0 0 / 0.3),
      0 12px 24px -8px rgb(0 0 0 / 0.45),
      0 40px 80px -20px rgb(0 0 0 / 0.6);
    transition:
      transform 0.55s cubic-bezier(0.2, 0.7, 0.2, 1),
      filter 0.3s ease,
      outline-color 0.3s ease;

    .joined & {
      transform: translate3d(0, 0, 0);
      filter: brightness(0.6) saturate(0.7);
    }

    .joined &.up {
      z-index: 1;
      transform: translate3d(0, 0, 30px);
      filter: none;
      outline: 2px solid var(--rx-accent);
      outline-offset: -2px;
    }

    &:focus-visible {
      outline: 2px solid var(--rx-accent);
      outline-offset: -2px;
    }
  }

  // ── Opening ──
  // Only when app.html stamped `reveal`, so without scripts or with reduced
  // motion the window is simply there. The fade is on the pieces and not on
  // the shot: anything less than opaque flattens its children, and their
  // depth would cut in the moment the shot finished fading.
  :global(.reveal) .stage:is(.wait, .open) .piece {
    pointer-events: none;
  }

  :global(.reveal) .stage.wait {
    .shot {
      transform: rotateX(4deg) rotateY(-2deg);
    }

    .piece {
      opacity: 0;
      transform: translate3d(0, 0, 0);
    }
  }

  :global(.reveal) .stage.open {
    .shot {
      transition-duration: 1.3s;
    }

    .piece {
      transition:
        transform 1.1s cubic-bezier(0.16, 1, 0.3, 1) calc(var(--i) * 80ms),
        opacity 0.7s ease-out calc(var(--i) * 80ms);
    }
  }

  :global(:root.light) .piece {
    box-shadow:
      0 1px 2px rgb(0 0 0 / 0.12),
      0 12px 24px -10px rgb(0 0 0 / 0.2),
      0 40px 80px -24px rgb(0 0 0 / 0.3);
  }

  :global(:root.light) .joined .piece:not(.up) {
    filter: brightness(0.85) saturate(0.6) opacity(0.75);
  }

  // The whole shot behind every piece, offset so this piece's region lands
  // under it. A background, so only the current theme's shot downloads.
  .whole {
    position: absolute;
    display: block;
    background: url('/img/rox/default-dark-1416.webp') 0 0 / 100% 100% no-repeat;
  }

  :global(:root.light) .whole {
    background-image: url('/img/rox/default-light-1416.webp');
  }

  // The original is 1416 wide, short of the stage on a dense or a very wide
  // screen. Those get a 2x upscale of it (Real-ESRGAN, realesr-animevideov3).
  // A phone is on the list: stacked, one piece of the window fills its width.
  @media (min-resolution: 1.5dppx), (min-width: 100rem) {
    .whole {
      background-image: url('/img/rox/default-dark-2832.webp');
    }

    :global(:root.light) .whole {
      background-image: url('/img/rox/default-light-2832.webp');
    }
  }

  .caption {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    width: min(100%, 36rem);
    min-height: var(--caption);
    margin: 0;
    padding-top: var(--space-xs);
    color: var(--rx-text);
    font-size: 0.875rem;
    line-height: 1.45;
    text-align: center;
    opacity: 0;
    transition: opacity 0.25s ease;

    &.shown {
      opacity: 1;
    }

    strong {
      color: var(--rx-bright);
      font-weight: 600;
    }
  }

  @media (max-width: 600px) {
    .stage {
      // No room kept under the stack: the caption lies over it instead
      --caption: 0rem;

      position: relative;

      // As wide as the stack's height allows, with room for its drift
      width: min(100%, calc(var(--stage-height) / (var(--tall) + 0.12)));
    }

    // A card over the far end of the stack from the piece it names: the
    // foot for the top two pieces, the head for the bottom two
    .caption {
      position: absolute;
      bottom: 0;
      left: 50%;
      z-index: 2;
      width: min(calc(100vw - 2 * var(--gutter)), 22rem);
      min-height: 0;
      padding: var(--space-xs) var(--space-sm);
      border: 1px solid var(--rx-border);
      background: color-mix(in srgb, var(--rx-root) 90%, transparent);
      backdrop-filter: blur(10px);
      font-size: 0.8rem;
      translate: -50% 0;
      pointer-events: none;

      &.high {
        top: 0;
        bottom: auto;
      }
    }

    // The tapped piece comes forward and fills the screen's width
    .joined .piece.up {
      transform: translate3d(0, 0, 60px) scale(var(--grow));
    }

    // ── The stack ──
    .shot {
      aspect-ratio: 1 / var(--tall);
      transform:
        rotateX(calc(5deg - var(--ty) * 3deg))
        rotateY(calc(-5deg + var(--tx) * 5deg));
    }

    .piece {
      --dx: var(--tall-dx);
      --dy: var(--tall-dy);

      left: 0;
      top: var(--tall-top);
      width: 100%;
      height: var(--tall-height);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .shot,
    .piece,
    .caption {
      transition: none;
    }
  }
</style>
