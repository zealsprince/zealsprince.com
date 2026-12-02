<script lang="ts">
  import type { GallerySection } from '$types/Content'
  import type { Slide } from '$types/Slide'
  import Slideshow from '$/components/Slideshow.svelte'
  import { reveal } from '$/lib/client/reveal'
  import { page } from '$app/state'
  import { sizeOf } from './art'

  interface Props {
    title: string
    /** Gallery names shown large as the pair at the top, in order */
    leads?: string[]
  }

  const { title, leads = [] }: Props = $props()

  interface Piece {
    title: string
    note?: string
    year?: number | string
    alt: string
    image: string
    href?: string
    width: number
    height: number
  }

  // Gallery names read "Title - Subtitle". The subtitle stands in for a note
  // when the item has no note of its own.
  const pieces: Piece[] = $derived(
    ((page.data.gallery ?? []) as GallerySection[])
      .flatMap(group => group.items ?? [])
      .map((item: Record<string, any>) => {
        const [name, ...rest] = String(item.name ?? '').split(' - ')
        const [width, height] = sizeOf(item.image)

        return {
          title: name,
          note: item.note ?? (rest.join(' - ') || undefined),
          year: item.year,
          alt: item.alt ?? item.name ?? '',
          image: item.image,
          href: item.url,
          width,
          height,
        }
      }),
  )

  const pair = $derived(leads.map(name => pieces.find(piece => piece.title === name)).filter(piece => !!piece))
  const rest = $derived(pieces.filter(piece => !pair.includes(piece)))

  // The slideshow steps through them in the order they hang
  const shown = $derived([...pair, ...rest])

  const slides: Slide[] = $derived(shown.map(piece => ({
    src: piece.image,
    alt: piece.alt,
    title: piece.title,
    year: piece.year,
    note: piece.note,
    href: piece.href,
    width: piece.width,
    height: piece.height,
  })))

  let open = $state(false)
  let index = $state(0)

  function show(piece: Piece) {
    index = shown.indexOf(piece)
    open = true
  }
</script>

{#snippet tile(piece: Piece, lead: boolean)}
  <figure class="piece" class:lead style={`--ratio:${piece.width / piece.height}`}>
    <button type="button" class="open" onclick={() => show(piece)} aria-haspopup="dialog">
      <img
        src={piece.image}
        alt={piece.alt}
        width={piece.width}
        height={piece.height}
        loading="lazy"
        decoding="async"
      />
    </button>

    <figcaption>
      <span class="name">{piece.title}</span>
      {#if piece.year}
        <span class="year">{piece.year}</span>
      {/if}
      {#if piece.note}
        <span class="note">{piece.note}</span>
      {/if}
    </figcaption>
  </figure>
{/snippet}

<section class="art" data-width="wide" use:reveal>
  <h2>{title}</h2>

  {#if pair.length}
    <div class="pair">
      {#each pair as piece (piece.image)}
        {@render tile(piece, true)}
      {/each}
    </div>
  {/if}

  {#if rest.length}
    <div class="row">
      {#each rest as piece (piece.image)}
        {@render tile(piece, false)}
      {/each}
    </div>
  {/if}
</section>

<Slideshow {slides} bind:open bind:index label={title} />

<style lang="scss">
  @use "@/vars.scss" as vars;

  .art {
    margin-block: var(--space-xl) var(--space-2xl);
  }

  // Under the block root so it outranks the shared .markdown h2 rule
  .art h2 {
    margin: 0 0 var(--space-lg);
    font-size: clamp(2.2rem, 4.5vw, 3.6rem);
    line-height: 1;

    &::after {
      display: none;
    }
  }

  figure {
    margin: 0;
  }

  .open {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    cursor: zoom-in;

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: 4px;
    }

    img {
      display: block;
      width: 100%;
      height: auto;
      border-radius: 0;
      transition: opacity 0.2s ease;
    }

    &:hover img {
      opacity: 0.88;
    }
  }

  figcaption {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--space-xs);
    margin-top: var(--space-xs);
    font-size: 0.9rem;
    line-height: 1.4;
  }

  .name {
    color: var(--color-primary);
    font-weight: 500;
  }

  .year {
    color: var(--me-pencil);
    font-variant-numeric: tabular-nums;
  }

  .note {
    flex-basis: 100%;
    color: var(--me-pencil);
  }

  // ── Hero and Villain ──
  // Side by side at every width, they only make sense together
  .pair {
    display: flex;
    justify-content: center;
    gap: clamp(0.75rem, 3vw, 2.5rem);
    margin-bottom: var(--space-xl);

    .piece {
      flex: 0 1 auto;
      width: min(50%, calc(82svh * var(--ratio)));
    }

    figcaption {
      font-size: 1.05rem;
    }
  }

  // ── The rest ──
  // Each tile grows by its aspect ratio, so the row shares one height
  .row {
    display: flex;
    gap: var(--space-md);

    .piece {
      flex: var(--ratio) 1 0;
      min-width: 0;
    }
  }

  @media (max-width: vars.$breakpoint-md) {
    .row {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
