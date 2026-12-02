<script lang="ts">
  import type { Slide } from '$types/Slide'
  import { swipe } from '$/lib/client/swipe'
  import { ChevronLeft, ChevronRight, X } from '@lucide/svelte'

  interface Props {
    slides: Slide[]
    open?: boolean
    index?: number
    /** Names the dialog for a screen reader */
    label?: string
  }

  let { slides, open = $bindable(false), index = $bindable(0), label = 'Slideshow' }: Props = $props()

  let dialog: HTMLDialogElement | undefined = $state()
  let view: HTMLElement | undefined = $state()

  // Which way the last step went, so the next picture slides in from that
  // side, and whether this one is wider than its frame and pans
  let direction = $state(0)
  let pans = $state(false)

  const slide = $derived(slides[index])
  const many = $derived(slides.length > 1)

  // The page decides when it opens. A closed dialog, Escape included, tells
  // the page back.
  $effect(() => {
    if (!dialog)
      return

    if (open && !dialog.open) {
      direction = 0
      dialog.showModal()
    }
    else if (!open && dialog.open) {
      dialog.close()
    }
  })

  // The ones either side come down while this one is looked at, so stepping
  // through never waits on the network
  $effect(() => {
    if (!open || !many)
      return

    for (const near of [index - 1, index + 1]) {
      const next = slides[(near + slides.length) % slides.length]
      const image = new Image()

      if (next.srcset)
        image.srcset = next.srcset

      image.src = next.src
    }
  })

  function step(by: number) {
    direction = by
    index = (index + by + slides.length) % slides.length
  }

  // The picture's own width, not the frame's scroll width: the slide-in
  // moves it sideways for a moment and would read as overflow
  function measure(event: Event) {
    pans = !!view && (event.currentTarget as HTMLElement).offsetWidth > view.clientWidth + 1
  }

  function keys(event: KeyboardEvent) {
    if (!many)
      return

    if (event.key === 'ArrowLeft')
      step(-1)
    else if (event.key === 'ArrowRight')
      step(1)
    else
      return

    event.preventDefault()
  }

  // Everything visible is a child of the dialog, so a click on the dialog
  // itself landed on the backdrop around the picture
  function dismiss(event: MouseEvent) {
    if (event.target === dialog)
      open = false
  }
</script>

<dialog
  bind:this={dialog}
  class="slideshow"
  aria-label={label}
  onclick={dismiss}
  onkeydown={keys}
  onclose={() => (open = false)}
>
  {#if open && slide}
    <!-- A picture that pans keeps the sideways drag for itself, and steps
         with the buttons -->
    <figure class="slide" style:--from="{direction * 48}px" use:swipe={{ onswipe: step, enabled: many && !pans }}>
      <div class="view" bind:this={view}>
        {#key slide.src}
          <img
            src={slide.src}
            srcset={slide.srcset}
            sizes={slide.srcset ? `min(100vw, ${slide.width}px)` : undefined}
            alt={slide.alt}
            width={slide.width}
            height={slide.height}
            draggable="false"
            onload={measure}
          />
        {/key}
      </div>

      {#if slide.title || slide.note || slide.href}
        <figcaption>
          {#if slide.title}
            <span class="name">{slide.title}</span>
          {/if}
          {#if slide.year}
            <span class="year">{slide.year}</span>
          {/if}
          {#if slide.note}
            <span class="note">{slide.note}</span>
          {/if}
          {#if slide.href}
            <a href={slide.href} target="_blank" rel="noopener">Full size</a>
          {/if}
        </figcaption>
      {/if}
    </figure>

    {#if many}
      <button type="button" class="step prev" onclick={() => step(-1)} aria-label="Previous">
        <ChevronLeft size={24} aria-hidden="true" />
      </button>
      <button type="button" class="step next" onclick={() => step(1)} aria-label="Next">
        <ChevronRight size={24} aria-hidden="true" />
      </button>

      <p class="count" aria-live="polite">{index + 1} / {slides.length}</p>
    {/if}

    <button type="button" class="close" onclick={() => (open = false)} aria-label="Close">
      <X size={22} aria-hidden="true" />
    </button>
  {/if}
</dialog>

<style lang="scss">
  @use "@/vars.scss" as vars;

  // A page can tune these from its kit: the corners of the picture, the
  // quieter caption ink, and a width the picture never shrinks below on a
  // phone, where a screenshot is better panned than squinted at
  .slideshow {
    --accent: var(--slideshow-accent, var(--color-link));
    --muted: var(--slideshow-muted, color-mix(in srgb, var(--color-text) 65%, var(--color-background)));

    width: 100vw;
    max-width: 100vw;
    height: 100svh;
    max-height: 100svh;
    margin: 0;
    padding: var(--space-lg) calc(var(--gutter) + 3.5rem);
    border: 0;
    background: transparent;
    color: var(--color-text);

    &::backdrop {
      background: color-mix(in srgb, var(--color-background) 92%, transparent);
      backdrop-filter: blur(8px);
    }

    // The column can't grow past the screen, so a picture wider than that
    // pans inside its frame instead of pushing the caption off the edge
    &[open] {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      place-items: center;
    }
  }

  .slide {
    display: flex;
    flex-direction: column;
    align-items: center;
    max-width: 100%;
    max-height: 100%;
    margin: 0;
  }

  .view {
    max-width: 100%;
    overflow: auto;
    overscroll-behavior: contain;
  }

  img {
    display: block;
    width: auto;
    height: auto;
    min-width: var(--slideshow-pan, 0px);
    max-width: 100%;
    max-height: calc(100svh - 2 * var(--space-lg) - 4rem);
    object-fit: contain;
    border-radius: var(--slideshow-radius, 0);
    animation: arrive 0.25s ease both;
  }

  @keyframes arrive {
    from {
      opacity: 0;
      translate: var(--from, 0) 0;
    }
  }

  figcaption {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: center;
    gap: 0 var(--space-xs);
    max-width: 60ch;
    margin-top: var(--space-xs);
    font-size: 0.95rem;
    line-height: 1.4;
    text-align: center;
  }

  .name {
    color: var(--color-primary);
    font-weight: 500;
  }

  .year,
  .note {
    color: var(--muted);
  }

  .year {
    font-variant-numeric: tabular-nums;
  }

  figcaption a {
    color: var(--accent);
  }

  // ── Controls ──
  .step,
  .close {
    position: fixed;
    display: grid;
    place-items: center;
    width: 3rem;
    height: 3rem;
    padding: 0;
    border: 1px solid color-mix(in srgb, var(--color-text) 18%, transparent);
    border-radius: 50%;
    background: color-mix(in srgb, var(--color-background) 70%, transparent);
    color: var(--color-primary);
    cursor: pointer;
    transition:
      border-color 0.2s ease,
      color 0.2s ease;

    &:hover {
      border-color: var(--accent);
      color: var(--accent);
    }

    &:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
  }

  .step {
    top: 50%;
    translate: 0 -50%;
  }

  .prev {
    left: var(--gutter);
  }

  .next {
    right: var(--gutter);
  }

  .close {
    top: var(--space-md);
    right: var(--gutter);
  }

  .count {
    position: fixed;
    top: var(--space-md);
    left: var(--gutter);
    margin: 0;
    line-height: 3rem;
    font-size: 0.85rem;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }

  // A phone has no room either side, so the steps sit along the bottom and
  // the picture takes the width
  @media (max-width: vars.$breakpoint-md) {
    .slideshow {
      padding: calc(var(--space-md) + 3rem) var(--space-xs) calc(var(--space-md) + 3.5rem);
    }

    img {
      max-height: calc(100svh - 2 * var(--space-md) - 10rem);
    }

    .step {
      top: auto;
      bottom: var(--space-md);
      translate: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    img {
      animation: none;
    }
  }
</style>
