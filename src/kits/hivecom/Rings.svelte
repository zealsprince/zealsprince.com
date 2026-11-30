<script lang="ts">
  import { reveal } from '$/lib/client/reveal'
  import { onMount } from 'svelte'

  interface Milestone {
    year: string
    title: string
    role: string
    text: string
  }

  interface Props {
    items?: Milestone[]
  }

  const { items = [] }: Props = $props()

  // The history as a comb growing out from one cell. Ring 0 is the
  // Raspberry Pi, and every milestone after it adds a ring around the last.
  const SIZE = 10
  const SQRT3 = Math.sqrt(3)
  const DIRECTIONS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]

  function ring(k: number) {
    if (k === 0)
      return [{ q: 0, r: 0 }]

    const cells = []
    let q = DIRECTIONS[4][0] * k
    let r = DIRECTIONS[4][1] * k

    for (const [dq, dr] of DIRECTIONS) {
      for (let i = 0; i < k; i++) {
        cells.push({ q, r })
        q += dq
        r += dr
      }
    }

    return cells
  }

  function hex(q: number, r: number) {
    const cx = SIZE * SQRT3 * (q + r / 2)
    const cy = SIZE * 1.5 * r
    const s = SIZE * 0.9

    return Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 180) * (60 * i - 30)

      return `${(cx + s * Math.cos(a)).toFixed(2)},${(cy + s * Math.sin(a)).toFixed(2)}`
    }).join(' ')
  }

  const rings = $derived(items.map((_, k) => ring(k).map(({ q, r }) => hex(q, r))))
  const extent = $derived(SIZE * 1.6 * Math.max(1, items.length))

  // Starts fully grown, on the latest ring
  let active = $derived(Math.max(0, items.length - 1))
  let grown = $state(true)
  let figure: HTMLElement | undefined = $state()

  // Grows ring by ring the first time it scrolls in. The server renders it
  // fully grown, so without JS or with reduced motion it simply is.
  onMount(() => {
    if (!figure || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return

    grown = false

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting)
        return

      grown = true
      observer.disconnect()
    }, { threshold: 0.35 })

    observer.observe(figure)

    return () => observer.disconnect()
  })
</script>

<figure class="hc-rings" class:grown data-width="wide" bind:this={figure} use:reveal>
  <div class="comb">
    <svg viewBox="{-extent} {-extent} {extent * 2} {extent * 2}" aria-hidden="true">
      {#each rings as cells, k (k)}
        <g class="ring" class:lit={k <= active} class:edge={k === active} style:--k={k}>
          {#each cells as points, i (i)}
            <polygon {points} />
          {/each}
        </g>
      {/each}
    </svg>
    <span class="year" aria-hidden="true">{items[active]?.year}</span>
  </div>

  <ol class="log">
    {#each items as item, k (item.year + item.title)}
      <li class:on={k === active} onmouseenter={() => active = k}>
        <span class="when">{item.year}</span>
        <div class="what">
          <button type="button" aria-pressed={k === active} onclick={() => active = k} onfocus={() => active = k}>
            <strong>{item.title}</strong>
            <span class="role">{item.role}</span>
          </button>
          <p>{item.text}</p>
        </div>
      </li>
    {/each}
  </ol>
</figure>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .hc-rings {
    margin: var(--space-lg) 0 var(--space-xl);
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
    gap: var(--space-xl);
    align-items: center;
  }

  // ── Comb ──
  .comb {
    position: relative;
    aspect-ratio: 1;
    max-width: 30rem;
    width: 100%;
    justify-self: center;

    svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
  }

  .ring polygon {
    fill: none;
    stroke: var(--hc-line);
    stroke-width: 0.8;
    transition:
      fill 0.35s ease,
      stroke 0.35s ease,
      opacity 0.5s ease,
      scale 0.5s ease;
  }

  .ring.lit polygon {
    fill: color-mix(in srgb, var(--color-link) calc(14% + var(--k) * 4%), transparent);
    stroke: color-mix(in srgb, var(--color-link) 45%, transparent);
  }

  .ring.edge polygon {
    fill: var(--color-link);
    stroke: var(--color-link);
  }

  // Not grown yet: every ring waits, then each one lands a beat after the last
  .hc-rings:not(.grown) .ring polygon {
    opacity: 0;
  }

  .hc-rings.grown .ring polygon {
    transition-delay: calc(var(--k) * 0.12s);
  }

  .year {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-family: var(--font-family);
    font-size: clamp(0.8rem, 2vw, 1rem);
    font-variant-numeric: tabular-nums;
    color: var(--hc-on-accent);
    pointer-events: none;
    mix-blend-mode: normal;
  }

  // The core cell is the only one the year sits on, so it needs its own
  // contrast when the active ring is further out
  .comb:has(.ring:first-child:not(.edge)) .year {
    color: var(--color-primary);
    text-shadow: 0 0 6px var(--color-background);
  }

  // ── Log ──
  .log {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.15rem;
  }

  .log li {
    display: grid;
    grid-template-columns: 5.5ch 1fr;
    gap: var(--space-sm);
    margin: 0;
    padding: var(--space-xs) var(--space-sm);
    border-left: 2px solid transparent;
    opacity: 0.72;
    transition:
      background 0.2s ease,
      border-color 0.2s ease,
      opacity 0.2s ease;

    &.on {
      border-left-color: var(--color-link);
      background: var(--hc-panel);
      opacity: 1;
    }
  }

  .when {
    font-family: var(--font-family);
    font-size: 0.85rem;
    color: var(--color-link);
    font-variant-numeric: tabular-nums;
    padding-top: 0.15rem;
  }

  .what {
    button {
      display: grid;
      gap: 0.1rem;
      padding: 0;
      border: none;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;

      &:focus-visible {
        outline: 2px solid var(--color-link);
        outline-offset: 3px;
      }
    }

    strong {
      color: var(--color-primary);
      font-weight: 650;
    }

    .role {
      font-family: var(--font-family);
      font-size: 0.75rem;
      opacity: 0.8;
    }

    p {
      margin: 0.3rem 0 0;
      font-size: 0.92rem;
      line-height: 1.5;
      text-align: start;
    }
  }

  @media (max-width: vars.$breakpoint-lg) {
    .hc-rings {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-md);
    }

    .comb {
      max-width: 18rem;
    }
  }
</style>
