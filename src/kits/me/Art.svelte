<script lang="ts">
  import type { GallerySection } from '$types/Content'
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

  let viewer: HTMLDialogElement | undefined = $state()
  let open: Piece | null = $state(null)

  function show(piece: Piece) {
    open = piece
    viewer?.showModal()
  }

  // A click that lands on the dialog itself, outside the figure, is the backdrop
  function dismiss(event: MouseEvent) {
    if (event.target === viewer)
      viewer?.close()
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

<dialog class="viewer" bind:this={viewer} onclick={dismiss} onclose={() => (open = null)}>
  {#if open}
    <figure>
      <img src={open.image} alt={open.alt} width={open.width} height={open.height} />
      <figcaption>
        <span class="name">{open.title}</span>
        {#if open.year}
          <span class="year">{open.year}</span>
        {/if}
        {#if open.note}
          <span class="note">{open.note}</span>
        {/if}
        {#if open.href}
          <a href={open.href} target="_blank" rel="noopener">Full size</a>
        {/if}
      </figcaption>
    </figure>

    <button type="button" class="close" onclick={() => viewer?.close()} aria-label="Close">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.5" />
      </svg>
    </button>
  {/if}
</dialog>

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

  // ── Viewer ──
  .viewer {
    max-width: 100vw;
    max-height: 100svh;
    width: 100vw;
    height: 100svh;
    margin: 0;
    padding: var(--space-lg) var(--gutter);
    border: 0;
    background: transparent;
    color: var(--color-text);

    &::backdrop {
      background: color-mix(in srgb, var(--color-background) 92%, transparent);
      backdrop-filter: blur(6px);
    }

    &[open] {
      display: grid;
      place-items: center;
    }

    figure {
      display: flex;
      flex-direction: column;
      align-items: center;
      max-height: 100%;
    }

    img {
      display: block;
      width: auto;
      height: auto;
      max-width: 100%;
      max-height: calc(100svh - 2 * var(--space-lg) - 4rem);
      border-radius: 0;
    }

    figcaption {
      justify-content: center;
      text-align: center;
    }

    .note {
      flex-basis: auto;
    }

    a {
      color: var(--color-link);
    }
  }

  .close {
    position: fixed;
    top: var(--space-md);
    right: var(--space-md);
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: var(--color-text);
    cursor: pointer;

    &:hover {
      color: var(--color-link);
    }

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: 2px;
    }
  }
</style>
