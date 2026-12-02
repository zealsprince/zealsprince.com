<script lang="ts">
  import type { Slide } from '$types/Slide'
  import Slideshow from '$/components/Slideshow.svelte'
  import { reveal } from '$/lib/client/reveal'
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
    <div class="row">
      {#each WALL as piece, at (piece.file)}
        <figure style:aspect-ratio="{piece.width} / {piece.height}">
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
      {/each}

      {#if href}
        <a class="more" {href} draggable="false">{cta ?? 'The full gallery'}</a>
      {/if}
    </div>
  </div>
</section>

<Slideshow {slides} bind:open bind:index label="Cover art, artwork and renders" />

<style lang="scss">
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

  .row {
    display: flex;
    align-items: stretch;
    gap: var(--space-sm);
    width: max-content;
    height: var(--row-height);
  }

  figure {
    position: relative;
    flex: none;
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

  img {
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

  // The end of the row, where the rest of the gallery picks up
  .more {
    flex: none;
    display: grid;
    place-items: center;
    width: calc(var(--row-height) * 0.8);
    padding: var(--space-sm);
    border: 1px solid var(--cat-line);
    font-size: 0.85rem;
    letter-spacing: 0.12em;
    line-height: 1.5;
    text-align: center;
    text-transform: uppercase;
    text-decoration: none;

    &::after {
      content: ' ↗';
    }

    &:hover {
      border-color: var(--color-link);
      background: color-mix(in srgb, var(--color-link) 8%, transparent);
    }
  }

  @media (hover: none) {
    figcaption {
      opacity: 1;
      transform: none;
    }
  }
</style>
