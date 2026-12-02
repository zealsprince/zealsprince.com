<script lang="ts">
  import type { Slide } from '$types/Slide'
  import type { Piece } from './data'
  import Slideshow from '$/components/Slideshow.svelte'
  import { reveal } from '$/lib/client/reveal'
  import { ArrowUpRight } from '@lucide/svelte'
  import { onMount } from 'svelte'
  import { WALL } from './data'

  interface Props {
    href?: string
    cta?: string
  }

  const { href, cta }: Props = $props()

  let wall: HTMLElement
  let lit = $state(false)

  const slides: Slide[] = WALL.map(piece => ({
    src: piece.full,
    alt: piece.name,
    title: piece.name,
    year: piece.year,
    width: piece.width,
    height: piece.height,
  }))

  // A phone hangs the wall in two rows. Each piece goes on whichever row is
  // shorter so far, which keeps them in order and ends the rows about level.
  const rows = (() => {
    const hung = [{ pieces: [] as { piece: Piece, at: number }[], length: 0 }, { pieces: [] as { piece: Piece, at: number }[], length: 0 }]

    WALL.forEach((piece, at) => {
      const row = hung[0].length <= hung[1].length ? hung[0] : hung[1]

      row.pieces.push({ piece, at })
      row.length += piece.width / piece.height
    })

    return hung.map(row => row.pieces)
  })()

  // The contact sheet behind the end card, nine pieces from across the wall
  const sheet = Array.from({ length: 9 }, (_, i) => WALL[(i * 7) % WALL.length])
  const host = $derived(href && URL.canParse(href) ? new URL(href).hostname : '')

  let open = $state(false)
  let index = $state(0)

  // A drag that pans the wall ends on a piece, and that release is not a
  // click on it
  let dragged = false

  function show(at: number) {
    if (dragged)
      return

    index = at
    open = true
  }

  // Mouse drag pans the wall. Touch and trackpads already scroll it natively,
  // so they are left alone.
  let drag: { x: number, left: number, moved: number } | undefined
  let velocity = 0
  let glide = 0

  function onPointerDown(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || event.button !== 0)
      return

    cancelAnimationFrame(glide)
    drag = { x: event.clientX, left: wall.scrollLeft, moved: 0 }
    dragged = false
    velocity = 0
  }

  function onPointerMove(event: PointerEvent) {
    lit = event.pointerType === 'mouse'

    if (!drag)
      return

    const dx = event.clientX - drag.x
    const before = wall.scrollLeft

    wall.scrollLeft = drag.left - dx
    velocity = wall.scrollLeft - before
    drag.moved = Math.max(drag.moved, Math.abs(dx))

    if (drag.moved > 4) {
      dragged = true
      wall.setPointerCapture(event.pointerId)
    }
  }

  function onPointerUp() {
    if (!drag)
      return

    drag = undefined

    // Let it coast to a stop
    const coast = () => {
      velocity *= 0.92
      wall.scrollLeft += velocity

      if (Math.abs(velocity) > 0.5)
        glide = requestAnimationFrame(coast)
    }

    glide = requestAnimationFrame(coast)
  }

  onMount(() => () => cancelAnimationFrame(glide))
</script>

{#snippet tile(piece: Piece, at: number)}
  <figure style:aspect-ratio="{piece.width} / {piece.height}" style:--shape={piece.width / piece.height}>
    <button type="button" class="open" onclick={() => show(at)} aria-haspopup="dialog" aria-label="Open {piece.name}">
      <img
        src={piece.file}
        alt={piece.name}
        width={piece.width}
        height={piece.height}
        loading="lazy"
        decoding="async"
        draggable="false"
      />
    </button>
    <figcaption><span>{piece.year}</span> {piece.name}</figcaption>
  </figure>
{/snippet}

<section class="wall-block" data-width="full" use:reveal>
  <!-- Focusable so the keyboard can scroll it, it's a scroll container -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    class="wall"
    class:lit
    role="region"
    aria-label="Cover art, artwork and renders from the gallery. Scroll sideways to move along it."
    tabindex="0"
    bind:this={wall}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
    onpointerleave={() => (lit = false)}
  >
    <div class="track">
      <!-- The same pieces hung twice, in one row and in two. The stylesheet
           shows one of them, and the other is never laid out or loaded. -->
      <div class="rows wide">
        <div class="row">
          {#each WALL as piece, at (piece.file)}
            {@render tile(piece, at)}
          {/each}
        </div>
      </div>

      <div class="rows narrow">
        {#each rows as row, i (i)}
          <div class="row">
            {#each row as { piece, at } (piece.file)}
              {@render tile(piece, at)}
            {/each}
          </div>
        {/each}
      </div>

      {#if href}
        <a class="more" {href} draggable="false" onclick={event => dragged && event.preventDefault()}>
          <span class="sheet" aria-hidden="true">
            {#each sheet as piece (piece.file)}
              <img src={piece.file} alt="" loading="lazy" decoding="async" draggable="false" />
            {/each}
          </span>

          <span class="go"><ArrowUpRight size={20} aria-hidden="true" /></span>

          <span class="label">
            {#if host}
              <span class="host">{host}</span>
            {/if}
            <span class="title">{cta ?? 'The full gallery'}</span>
          </span>
        </a>
      {/if}
    </div>
  </div>
</section>

<Slideshow {slides} bind:open bind:index label="Cover art, artwork and renders" />

<style lang="scss">
  @use "@/vars.scss" as vars;

  .wall-block {
    margin-block: var(--space-lg) var(--space-xl);
  }

  .wall {
    --row-height: clamp(11rem, 22vw, 16rem);

    position: relative;
    padding: var(--space-md) var(--gutter);
    overflow-x: auto;
    overscroll-behavior-x: contain;
    cursor: grab;
    user-select: none;
    scrollbar-width: thin;
    scrollbar-color: var(--cat-line) transparent;

    &:active {
      cursor: grabbing;
    }
  }

  .track {
    display: flex;
    align-items: stretch;
    gap: var(--space-sm);
    width: max-content;
  }

  .rows {
    display: flex;
    flex-direction: column;
    gap: var(--space-sm);
  }

  .narrow {
    display: none;
  }

  .row {
    display: flex;
    align-items: stretch;
    gap: var(--space-sm);
    height: var(--row-height);
  }

  figure {
    position: relative;
    flex: 0 0 auto;
    height: 100%;
    margin: 0;
    overflow: hidden;
    background: var(--cat-film);
    box-shadow: 0 10px 24px rgba(40, 30, 10, 0.18);
  }

  // The whole piece is the button, so the caption laid over it stays a plain
  // caption and a click anywhere on the picture opens it
  .open {
    display: block;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    background: none;
    cursor: inherit;

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: -2px;
    }
  }

  figure img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 0;
    transition: transform 0.4s ease;
  }

  figure:hover img {
    transform: scale(1.04);
  }

  figcaption {
    position: absolute;
    inset: auto 0 0;
    pointer-events: none;
    padding: var(--space-lg) var(--space-xs) var(--space-2xs);
    background: linear-gradient(to top, rgba(13, 13, 13, 0.9), transparent);
    color: var(--cat-film-text);
    font-size: 0.75rem;
    line-height: 1.3;
    opacity: 0;
    transform: translateY(6px);
    transition:
      opacity 0.2s ease,
      transform 0.2s ease;

    span {
      color: var(--cat-gold);
      font-variant-numeric: tabular-nums;
    }
  }

  figure:hover figcaption {
    opacity: 1;
    transform: none;
  }

  // On a dark wall the pieces hang in the dark and only the one under the
  // pointer is lit. Touch has no pointer to follow, so it gets the wall lit.
  :global(:root.dark) .wall {
    figure {
      box-shadow: 0 0 0 1px rgba(254, 206, 126, 0.08);
    }

    &.lit figure {
      filter: brightness(0.55);
      transition: filter 0.3s ease;
    }

    &.lit figure:hover {
      filter: none;
    }
  }

  // The end of the wall, where the rest of the gallery picks up: a contact
  // sheet of what is on it, fading down into where it leads. Film, so it
  // stays dark on the light page like the pieces do.
  .wall .more {
    position: relative;
    flex: none;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    width: calc(var(--row-height) * 1.15);
    padding: var(--space-sm);
    overflow: hidden;
    border: 1px solid var(--cat-line);
    background: var(--cat-film);
    color: var(--cat-film-text);
    text-decoration: none;
    transition: border-color 0.2s ease;

    &:hover {
      border-color: var(--cat-gold);
      color: var(--cat-film-text);
    }
  }

  .sheet {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: repeat(3, minmax(0, 1fr));
    gap: 2px;
    opacity: 0.5;
    filter: saturate(0.55);
    mask-image: linear-gradient(to bottom, #000 25%, transparent 88%);
    transition:
      opacity 0.3s ease,
      filter 0.3s ease;

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 0;
    }
  }

  .more:hover .sheet {
    opacity: 0.85;
    filter: none;
  }

  .go {
    position: absolute;
    top: var(--space-sm);
    right: var(--space-sm);
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    border: 1px solid rgba(254, 206, 126, 0.5);
    border-radius: 50%;
    background: rgba(13, 13, 13, 0.65);
    color: var(--cat-gold);
    transition:
      background 0.2s ease,
      color 0.2s ease,
      translate 0.2s ease;
  }

  .more:hover .go {
    background: var(--cat-gold);
    color: var(--cat-film);
    translate: 2px -2px;
  }

  .label {
    position: relative;
    display: grid;
    gap: 0.3rem;
    text-transform: uppercase;
  }

  .host {
    color: var(--cat-gold);
    font-size: 0.7rem;
    letter-spacing: 0.18em;
  }

  .title {
    font-size: 1.05rem;
    font-weight: 300;
    letter-spacing: 0.2em;
    line-height: 1.4;
  }

  // Two rows on a phone, so twice as much of the wall is on screen at once.
  // The shorter row stretches to the longer one's length, each piece by its
  // own share, and the pictures crop to fit.
  @media (max-width: vars.$breakpoint-md) {
    .wall {
      --row-height: 9.5rem;
    }

    .wide {
      display: none;
    }

    .narrow {
      display: flex;
    }

    .narrow figure {
      flex-grow: var(--shape);
    }
  }

  @media (hover: none) {
    figcaption {
      opacity: 1;
      transform: none;
    }
  }
</style>
