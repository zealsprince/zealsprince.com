<script lang="ts">
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { reveal } from '$/lib/client/reveal'
  import { theme } from '$/lib/client/theme.svelte'
  import { onMount } from 'svelte'

  interface Entry {
    name: string
    value: number
    label: string
  }

  interface Props {
    /** A floor: the page says "more than" this many */
    total: number
    mods?: Entry[]
    dependents?: number
    since?: string
    maintained?: number
  }

  const { total, mods = [], dependents, since, maintained }: Props = $props()

  // The form's printed scale runs 1 to 1,000,000 in decades. Anything bigger
  // has nowhere to go but through the end of it.
  const DECADES = 6
  const TICKS = ['1', '10', '100', '1K', '10K', '100K', '1M']

  // Dependents grid: 62 x 31 holds 1,922 slots, the closest 2:1 box over 1,900
  const COLS = 62
  const ROWS = 31

  const bars = $derived([
    ...mods.map(mod => ({ name: mod.name, label: mod.label, span: Math.log10(mod.value) / DECADES })),
    { name: 'Both', label: `${format(total)}+`, span: Math.log10(total) / DECADES },
  ])

  // 1 is the finished state, which is also what the server renders
  let progress = $state(1)

  const counter = $derived(progress >= 1 ? `${format(total)}+` : format(Math.round(total ** progress)))

  let section: HTMLElement | undefined = $state()
  let canvas: HTMLCanvasElement | undefined = $state()

  function format(n: number) {
    return n.toLocaleString('en-US')
  }

  function drawGrid(lit: number) {
    if (!canvas || !dependents)
      return

    const ctx = canvas.getContext('2d')
    if (!ctx)
      return

    const ratio = window.devicePixelRatio || 1
    const width = canvas.clientWidth
    const height = canvas.clientHeight

    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.scale(ratio, ratio)

    const style = getComputedStyle(canvas)
    const on = style.getPropertyValue('--cell-on').trim()
    const off = style.getPropertyValue('--cell-off').trim()

    const cell = width / COLS
    const gap = Math.max(1, cell * 0.22)

    for (let i = 0; i < COLS * ROWS; i++) {
      const x = (i % COLS) * cell
      const y = Math.floor(i / COLS) * cell

      if (i < Math.min(lit, dependents)) {
        ctx.fillStyle = on
        ctx.fillRect(x, y, cell - gap, cell - gap)
      }
      else {
        ctx.strokeStyle = off
        ctx.lineWidth = 1
        ctx.strokeRect(x + 0.5, y + 0.5, cell - gap - 1, cell - gap - 1)
      }
    }
  }

  // Steps rather than a smooth ease, so the tally ticks over like a machine
  function run() {
    const start = performance.now()
    const duration = 2200

    function frame(now: number) {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - t) ** 3

      progress = Math.round(eased * 40) / 40
      drawGrid(Math.floor(eased * (dependents ?? 0)))

      if (t < 1)
        requestAnimationFrame(frame)
    }

    requestAnimationFrame(frame)
  }

  onMount(() => {
    if (!section)
      return

    const reduced = prefersReducedMotion()
    const visible = section.getBoundingClientRect().top < window.innerHeight

    if (reduced || visible) {
      drawGrid(dependents ?? 0)
    }
    else {
      progress = 0
      drawGrid(0)
    }

    const resize = new ResizeObserver(() => drawGrid(progress >= 1 ? (dependents ?? 0) : 0))
    if (canvas)
      resize.observe(canvas)

    const observer = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting || progress >= 1)
        return

      observer.disconnect()
      run()
    }, { threshold: 0.35 })

    observer.observe(section)

    return () => {
      observer.disconnect()
      resize.disconnect()
    }
  })

  // Cell colours come from the theme, so repaint on a flip
  $effect(() => {
    void theme.current
    requestAnimationFrame(() => drawGrid(progress >= 1 ? (dependents ?? 0) : 0))
  })
</script>

<section class="quota" data-width="wide" bind:this={section} use:reveal>
  <header class="top">
    <div>
      <p class="lc-label">Tally sheet / downloads</p>
      <h2>Three and a half million downloads</h2>
    </div>
    <p class="counter" aria-label="More than {format(total)} downloads"><span aria-hidden="true">{counter}</span></p>
  </header>

  <div class="grid">
    <div class="ruler" style:--p={progress}>
      <div class="scale">
        <ol class="ticks" aria-hidden="true">
          {#each TICKS as tick, i (tick)}
            <li style:--at={i / DECADES}>{tick}</li>
          {/each}
        </ol>

        <ul class="bars">
          {#each bars as bar (bar.name)}
            <li class="bar" class:total={bar.name === 'Both'} style:--span={bar.span}>
              <span class="name">{bar.name} <strong>{bar.label}</strong></span>
              <span class="track" aria-hidden="true">
                <span class="fill"></span>
                <span class="over lc-tape"></span>
              </span>
            </li>
          {/each}
        </ul>

        <p class="cap lc-label" aria-hidden="true">Form limit 1,000,000</p>
      </div>

      <p class="verdict" class:shown={progress >= 1}>
        <span class="lc-stamp">Limit exceeded</span>
      </p>
    </div>

    {#if dependents}
      <figure class="deps">
        <canvas bind:this={canvas} aria-hidden="true" style:aspect-ratio="{COLS} / {ROWS}"></canvas>
        <figcaption>
          <strong>{format(dependents)}+</strong>
          <span>packages depend on them, one mark each</span>
        </figcaption>
      </figure>
    {/if}
  </div>

  <dl class="facts">
    {#if since}
      <div><dt class="lc-label">On Thunderstore since</dt><dd>{since}</dd></div>
    {/if}
    {#if maintained}
      <div><dt class="lc-label">Mods</dt><dd>{maintained}, both maintained</dd></div>
    {/if}
  </dl>
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .quota {
    margin-block: 0 var(--space-2xl);
    padding: var(--space-md) var(--space-lg) var(--space-lg);
    border: 1px solid var(--lc-line);
    border-top: 0.6rem solid var(--color-link);
    background: var(--lc-panel);
  }

  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-sm) var(--space-lg);
    padding-bottom: var(--space-sm);
    border-bottom: 1px solid var(--lc-line);

    p {
      margin: 0;
    }
  }

  .top h2 {
    margin: 0.3rem 0 0;
    max-width: 16ch;
  }

  .counter {
    font-family: var(--lc-display);
    font-size: clamp(3rem, 8vw, 5.5rem);
    line-height: 0.85;
    color: var(--color-link);
    text-shadow: var(--lc-glow);
    font-variant-numeric: tabular-nums;
  }

  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
    gap: var(--space-lg);
    margin-top: var(--space-lg);
    align-items: start;
  }

  // ── Log ruler ──

  // The scale stops short of the column so the over-limit run has room to
  // spill out without widening the page.
  .ruler {
    position: relative;
    padding-right: 11%;
  }

  .scale {
    position: relative;
    padding-top: 1.6rem;
    border-right: 2px solid var(--color-primary);
    background:
      repeating-linear-gradient(to right, var(--lc-line) 0 1px, transparent 1px calc(100% / 6));
    background-size: 100% 100%;
  }

  .ticks {
    position: absolute;
    inset: 0 0 auto;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 0.68rem;
    color: var(--lc-dim);

    li {
      position: absolute;
      left: calc(var(--at) * 100%);
      translate: -50% 0;
    }

    li:first-child {
      translate: 0 0;
    }

    li:last-child {
      translate: -100% 0;
    }
  }

  .bars {
    margin: 0;
    padding: 0 0 var(--space-sm);
    list-style: none;
    display: grid;
    gap: var(--space-sm);
  }

  .bar {
    display: grid;
    gap: 0.3rem;
    margin: 0;
  }

  .name {
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--lc-dim);

    strong {
      color: var(--color-primary);
      font-weight: 600;
      margin-left: 0.4em;
    }
  }

  // Width runs on the log scale and may pass 100%. The fill stops at the cap,
  // whatever is left over is printed as tape.
  .track {
    --w: calc(var(--span) * var(--p, 1));

    display: flex;
    height: 1.1rem;
    width: calc(var(--w) * 100%);
  }

  .fill {
    flex: 0 0 auto;
    width: calc(min(1, 1 / max(var(--w), 0.0001)) * 100%);
    background: var(--color-primary);
    box-shadow: var(--lc-glow-soft);
  }

  .over {
    flex: 1 1 auto;
    min-width: 0;
  }

  .total .track {
    height: 1.6rem;
  }

  .total .fill {
    background: var(--color-link);
    box-shadow: var(--lc-glow);
  }

  .total .name strong {
    color: var(--color-link);
  }

  .cap {
    position: absolute;
    right: 0.5rem;
    bottom: -1.6rem;
    margin: 0;
    white-space: nowrap;
  }

  .verdict {
    display: flex;
    justify-content: flex-end;
    margin: var(--space-lg) 0 0;

    .lc-stamp {
      font-size: clamp(1.4rem, 5vw, 2rem);
      white-space: nowrap;
    }
  }

  :global(.reveal) .verdict {
    opacity: 0;
    scale: 1.4;
    transition: opacity 0.15s ease-out, scale 0.2s cubic-bezier(0.3, 1.6, 0.6, 1);
  }

  :global(.reveal) .verdict.shown {
    opacity: 1;
    scale: 1;
  }

  // ── Dependents ──

  .deps {
    margin: 0;

    canvas {
      display: block;
      width: 100%;
      --cell-on: #e8503f;
      --cell-off: rgb(75 43 34 / 0.6);
    }

    figcaption {
      display: grid;
      gap: 0.2rem;
      margin-top: var(--space-xs);
      font-size: 0.8rem;
      color: var(--lc-dim);
    }

    strong {
      font-family: var(--lc-display);
      font-size: 2.4rem;
      font-weight: 400;
      line-height: 0.9;
      color: var(--color-primary);
    }
  }

  :global(:root.light) .deps canvas {
    --cell-on: #2a2219;
    --cell-off: rgb(42 34 25 / 0.25);
  }

  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-xs) var(--space-xl);
    margin: var(--space-lg) 0 0;
    padding-top: var(--space-sm);
    border-top: 1px dashed var(--lc-line);

    div {
      display: grid;
      gap: 0.15rem;
    }

    dd {
      margin: 0;
      color: var(--color-primary);
    }
  }

  @media (max-width: vars.$breakpoint-lg) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: vars.$breakpoint-md) {
    .quota {
      padding: var(--space-sm) var(--space-md) var(--space-md);
    }
  }
</style>
