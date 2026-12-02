<script lang="ts">
  import type { Slide } from '$types/Slide'
  import Slideshow from '$/components/Slideshow.svelte'
  import { reveal } from '$/lib/client/reveal'
  import { swipe } from '$/lib/client/swipe'
  import { ChevronLeft, ChevronRight, Maximize2 } from '@lucide/svelte'
  import Mark from './Mark.svelte'
  import { IMG, TOURS } from './screens'

  interface Props {
    /** Key into TOURS */
    product: string
  }

  const { product }: Props = $props()

  const tour = $derived(TOURS[product])

  // One flat run of screens, so previous and next walk straight through the
  // groups and the tabs are only a way to jump
  const shots = $derived(
    tour.groups.flatMap((group, at) => group.shots.map(shot => ({ ...shot, group: at }))),
  )

  let index = $state(0)
  let enlarged = $state(false)

  const current = $derived(shots[index])

  const slides: Slide[] = $derived(shots.map(shot => ({
    src: `${IMG}/${shot.image}-1800.webp`,
    srcset: `${IMG}/${shot.image}-720.webp 720w, ${IMG}/${shot.image}-1800.webp 1800w`,
    alt: `${tour.name}: ${shot.title}`,
    title: shot.title,
    note: shot.text,
    width: 1800,
    height: Math.round(1800 / shot.ratio),
  })))
  const siblings = $derived(shots.filter(shot => shot.group === current.group))

  function jump(group: number) {
    index = shots.findIndex(shot => shot.group === group)
  }

  function step(by: number) {
    index = (index + by + shots.length) % shots.length
  }

  function keys(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft')
      step(-1)
    else if (event.key === 'ArrowRight')
      step(1)
    else
      return

    event.preventDefault()
  }

</script>

<section class="tour {tour.mark} tn-field" data-width="wide" use:reveal>
  <header>
    <p class="product">
      <Mark product={tour.mark} />
      {tour.name}
    </p>

    <div class="tabs" role="group" aria-label="Parts of {tour.name}">
      {#each tour.groups as group, at (group.name)}
        <button type="button" class:on={at === current.group} aria-pressed={at === current.group} onclick={() => jump(at)}>
          {group.name}
        </button>
      {/each}
    </div>
  </header>

  <!-- The arrow keys page through the screens from here -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div class="viewer" role="group" aria-label="{tour.name} screens" tabindex="0" onkeydown={keys}>
    <button type="button" class="frame" use:swipe={{ onswipe: step }} onclick={() => (enlarged = true)} aria-label="Enlarge {current.title}">
      {#key current.image}
        <img
          src="{IMG}/{current.image}-1800.webp"
          srcset="{IMG}/{current.image}-720.webp 720w, {IMG}/{current.image}-1800.webp 1800w"
          sizes="(max-width: 900px) 100vw, 760px"
          alt="{tour.name}: {current.title}"
          width="1800"
          height={Math.round(1800 / current.ratio)}
          loading="lazy"
          decoding="async"
        />
      {/key}

      <span class="enlarge" aria-hidden="true"><Maximize2 size={14} /></span>
    </button>

    <div class="caption" aria-live="polite">
      <p class="where">{tour.groups[current.group].name}</p>
      <h3>{current.title}</h3>
      <p class="text">{current.text}</p>

      <div class="pager">
        <button type="button" onclick={() => step(-1)} aria-label="Previous screen"><ChevronLeft size={18} /></button>
        <span>{index + 1} / {shots.length}</span>
        <button type="button" onclick={() => step(1)} aria-label="Next screen"><ChevronRight size={18} /></button>
      </div>
    </div>
  </div>

  <ul class="strip">
    {#each siblings as shot (shot.image)}
      <li>
        <button
          type="button"
          class:on={shot.image === current.image}
          aria-pressed={shot.image === current.image}
          aria-label={shot.title}
          onclick={() => index = shots.findIndex(item => item.image === shot.image)}
        >
          <img src="{IMG}/{shot.image}-720.webp" alt="" width="720" height={Math.round(720 / shot.ratio)} loading="lazy" decoding="async" />
        </button>
      </li>
    {/each}
  </ul>

  <Slideshow {slides} bind:open={enlarged} bind:index label="{tour.name} screens" />
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .tour {
    --product: var(--tn-pink);

    // The band kit.scss paints behind the block takes the product's own
    // colour, so CTRL's stretch of page runs pink and AI's runs purple
    --tn-near: var(--product);
    --tn-far: var(--tn-blue);

    margin-block: var(--space-lg) var(--space-xl);

    &.ai {
      --product: var(--tn-ai);
      --tn-far: var(--tn-violet);
    }
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm) var(--space-md);
    margin-bottom: var(--space-sm);
  }

  .product {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin: 0;
    font-size: 1.15rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--color-primary);

    :global(.mark) {
      height: 1.1em;
      color: var(--product);
    }
  }

  // ── Tabs ──
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;

    button {
      padding: 0.35rem 0.8rem;
      border: 1px solid transparent;
      border-radius: 999px;
      background: none;
      color: var(--tn-dim);
      font: inherit;
      font-size: 0.85rem;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      transition:
        color 0.2s ease,
        background-color 0.2s ease,
        border-color 0.2s ease;

      &:hover {
        color: var(--color-primary);
      }

      &.on {
        border-color: color-mix(in srgb, var(--product) 45%, transparent);
        background: color-mix(in srgb, var(--product) 14%, transparent);
        color: var(--color-primary);
      }

      &:focus-visible {
        outline: 2px solid var(--product);
        outline-offset: 2px;
      }
    }
  }

  // ── The screen and its caption ──
  .viewer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(13rem, 17rem);
    gap: var(--space-md);
    align-items: stretch;
    padding: var(--space-sm);
    border: 1px solid var(--tn-line);
    border-radius: calc(var(--border-radius) + var(--space-2xs));
    background: var(--tn-panel);

    &:focus-visible {
      outline: 2px solid var(--product);
      outline-offset: 3px;
    }
  }

  // One shape for every screen, so paging never moves the layout. A screen
  // taller than the frame shows its top here and all of itself enlarged.
  .frame {
    position: relative;
    display: block;
    aspect-ratio: 1.658;
    padding: 0;
    border: 1px solid var(--tn-line);
    border-radius: var(--border-radius);
    overflow: hidden;
    background: var(--tn-well);
    cursor: zoom-in;

    img {
      display: block;
      width: 100%;
      height: 100%;
      margin: 0;
      object-fit: cover;
      object-position: top;
      animation: arrive 0.35s ease both;
    }

    &:focus-visible {
      outline: 2px solid var(--product);
      outline-offset: 2px;
    }
  }

  .enlarge {
    position: absolute;
    right: 0.6rem;
    bottom: 0.6rem;
    display: grid;
    place-items: center;
    width: 1.9rem;
    height: 1.9rem;
    border-radius: 50%;
    background: color-mix(in srgb, #140d26 78%, transparent);
    color: #ffffff;
    opacity: 0;
    transition: opacity 0.2s ease;

    .frame:hover &,
    .frame:focus-visible & {
      opacity: 1;
    }
  }

  @keyframes arrive {
    from {
      opacity: 0;
      scale: 1.015;
    }
  }

  .caption {
    display: flex;
    flex-direction: column;
    padding: var(--space-2xs) var(--space-2xs) 0 0;
    text-align: left;
  }

  .where {
    margin: 0 0 var(--space-3xs);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--product);
  }

  // Under the block root so it outranks the shared .markdown h3 rule
  .caption h3 {
    margin: 0 0 var(--space-2xs);
    font-size: 1.3rem;
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: -0.01em;
    color: var(--color-primary);

    &::after {
      display: none;
    }
  }

  .caption .text {
    margin: 0;
    font-size: 0.95rem;
    line-height: 1.5;
    text-align: left;
    hyphens: manual;
  }

  .pager {
    display: flex;
    align-items: center;
    gap: var(--space-2xs);
    margin-top: auto;
    padding-top: var(--space-sm);
    font-size: 0.85rem;
    font-variant-numeric: tabular-nums;
    color: var(--tn-dim);

    span {
      min-width: 4.2em;
      text-align: center;
    }
  }

  .pager button {
    display: grid;
    place-items: center;
    width: 2.2rem;
    height: 2.2rem;
    border: 1px solid var(--tn-line);
    border-radius: 50%;
    background: none;
    color: var(--color-primary);
    cursor: pointer;
    transition:
      border-color 0.2s ease,
      background-color 0.2s ease;

    &:hover {
      border-color: var(--product);
      background: color-mix(in srgb, var(--product) 14%, transparent);
    }

    &:focus-visible {
      outline: 2px solid var(--product);
      outline-offset: 2px;
    }
  }

  // ── The other screens in this part ──
  .strip {
    display: flex;
    gap: var(--space-2xs);
    margin: var(--space-2xs) 0 0;
    padding: 0;
    list-style: none;
    overflow-x: auto;
    scrollbar-width: thin;

    li {
      flex: 0 0 auto;
      margin: 0;
    }

    button {
      display: block;
      width: 7.5rem;
      aspect-ratio: 1.658;
      padding: 0;
      border: 1px solid var(--tn-line);
      border-radius: calc(var(--border-radius) * 0.6);
      overflow: hidden;
      background: var(--tn-well);
      opacity: 0.55;
      cursor: pointer;
      transition:
        opacity 0.2s ease,
        border-color 0.2s ease;

      &:hover {
        opacity: 0.9;
      }

      &.on {
        border-color: var(--product);
        opacity: 1;
      }

      &:focus-visible {
        outline: 2px solid var(--product);
        outline-offset: -2px;
        opacity: 1;
      }
    }

    img {
      display: block;
      width: 100%;
      height: 100%;
      margin: 0;
      object-fit: cover;
      object-position: top;
    }
  }

  @media (max-width: vars.$breakpoint-lg) {
    .viewer {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-sm);
    }

    .caption {
      padding: 0 var(--space-3xs) var(--space-3xs);
    }
  }

  @media (max-width: vars.$breakpoint-md) {
    // One line that scrolls sideways, in place of three wrapped rows
    .tabs {
      flex-wrap: nowrap;
      width: 100%;
      overflow-x: auto;
      scrollbar-width: none;
    }

    .viewer {
      padding: var(--space-2xs);
    }

    .strip button {
      width: 5.5rem;
    }

  }

  @media (prefers-reduced-motion: reduce) {
    .frame img {
      animation: none;
    }
  }
</style>
