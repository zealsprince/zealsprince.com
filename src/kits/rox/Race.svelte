<script lang="ts">
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { reveal } from '$/lib/client/reveal'
  import { onMount } from 'svelte'

  interface Player {
    name: string
    /** Seconds to a visible window. Missing where the run never produced one. */
    up?: number
    /** Seconds until the CPU settles. Missing means it never did. */
    loaded?: number
    /** MB, PSS across the process tree */
    memory: number
    /** Idle CPU, percent */
    cpu: number
    self?: boolean
  }

  interface Props {
    players: Player[]
    rig?: string
    html?: string
  }

  const { players, rig, html }: Props = $props()

  // Real seconds on a linear axis. The slowest player that settles sets the
  // end, plus a little room so its marker isn't on the edge.
  const slowest = $derived(Math.max(...players.map(p => p.loaded ?? 0)))
  const end = $derived(Math.ceil(slowest + 2))
  const ticks = $derived(Array.from({ length: Math.floor(end / 5) + 1 }, (_, i) => i * 5))
  const heaviest = $derived(Math.max(...players.map(p => p.memory)))

  let t = $state(Number.POSITIVE_INFINITY)
  let running = $state(false)
  let root: HTMLElement | undefined = $state()

  const clock = $derived(Math.min(t, end))
  const done = $derived(t >= end)

  let raf = 0
  let last = 0

  // Accumulated per frame and capped, so a hidden tab, where rAF stops,
  // pauses the clock instead of jumping it ahead
  function frame(now: number) {
    t += Math.min(0.1, (now - last) / 1000)
    last = now

    if (t >= end) {
      running = false
      raf = 0
      return
    }

    raf = requestAnimationFrame(frame)
  }

  function run() {
    cancelAnimationFrame(raf)
    t = 0
    running = true
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  function finish() {
    cancelAnimationFrame(raf)
    raf = 0
    running = false
    t = Number.POSITIVE_INFINITY
  }

  onMount(() => {
    if (prefersReducedMotion() || !root)
      return

    // Starts once, the first time most of it is on screen. Until then it sits
    // at zero, so nobody scrolls in on a race that already finished.
    const box = root.getBoundingClientRect()
    if (box.top > window.innerHeight)
      t = 0

    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting)
        return

      watcher.disconnect()
      if (t === 0)
        run()
    }, { threshold: 0.5 })

    watcher.observe(root)

    return () => {
      watcher.disconnect()
      cancelAnimationFrame(raf)
    }
  })

  function seconds(value: number) {
    return `${value.toFixed(1).replace(/\.0$/, '')} s`
  }

  function memory(mb: number) {
    return mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : `${mb} MB`
  }

  function pct(value: number) {
    return `${Math.min(100, value / end * 100)}%`
  }

  // What a cell shows while the clock runs, and what it says when it's done
  function upCell(p: Player) {
    if (p.up === undefined)
      return '-'

    return clock >= p.up ? seconds(p.up) : clock.toFixed(1)
  }

  function loadedCell(p: Player) {
    if (p.loaded === undefined)
      return done ? 'never settles' : clock.toFixed(1)

    return clock >= p.loaded ? seconds(p.loaded) : clock.toFixed(1)
  }

  // Memory and CPU are only known once a player has something to measure
  function measured(p: Player) {
    return clock >= (p.loaded ?? p.up ?? 0)
  }
</script>

<section class="race rx-band" data-width="wide" bind:this={root} use:reveal aria-labelledby="race-title">
  <header class="bar">
    <p class="title" id="race-title">Launch, 50k tracks</p>

    <output class="clock" aria-hidden="true">T+{clock.toFixed(1).padStart(4, '0')} s</output>

    <div class="actions">
      <button type="button" onclick={run}>{running ? 'Restart' : 'Run it again'}</button>
      <button type="button" onclick={finish} disabled={done}>Skip to the end</button>
    </div>
  </header>

  <div class="table" role="table" aria-label="Launch benchmark against other desktop players">
    <div class="row head" role="row">
      <span role="columnheader">Player</span>
      <span role="columnheader" class="lane-head" aria-hidden="true">
        {#each ticks as tick (tick)}
          <i style:left={pct(tick)}>{tick}</i>
        {/each}
      </span>
      <span role="columnheader" class="num c-up">Window up</span>
      <span role="columnheader" class="num c-loaded">Fully loaded</span>
      <span role="columnheader" class="num c-mem">Memory</span>
      <span role="columnheader" class="num c-cpu">Idle CPU</span>
    </div>

    {#each players as p (p.name)}
      {@const settled = p.loaded !== undefined && clock >= p.loaded}
      <div class="row" class:self={p.self} class:settled role="row">
        <span role="rowheader" class="name">{p.name}</span>

        <span class="lane" aria-hidden="true">
          <b class="fill" class:open={p.loaded === undefined} style:width={pct(Math.min(clock, p.loaded ?? end))}></b>
          {#if p.up !== undefined && clock >= p.up}
            <i class="mark up" style:left={pct(p.up)} title="Window up"></i>
          {/if}
          {#if settled}
            <i class="mark done" style:left={pct(p.loaded!)}></i>
          {/if}
        </span>

        <span role="cell" class="num c-up" class:pending={p.up !== undefined && clock < p.up}>
          <span aria-hidden="true">{upCell(p)}</span>
          <span class="sr-only">{p.up === undefined ? 'not measured' : seconds(p.up)}</span>
        </span>

        <span role="cell" class="num c-loaded" class:pending={!settled && !(done && p.loaded === undefined)} class:never={done && p.loaded === undefined}>
          <span aria-hidden="true">{loadedCell(p)}</span>
          <span class="sr-only">{p.loaded === undefined ? 'never settles' : seconds(p.loaded)}</span>
        </span>

        <span role="cell" class="num memory" class:pending={!measured(p)}>
          <i class="gauge" style:width="{measured(p) ? Math.max(2, p.memory / heaviest * 100) : 0}%" aria-hidden="true"></i>
          <span>{memory(p.memory)}</span>
        </span>

        <span role="cell" class="num c-cpu" class:pending={!measured(p)} class:hot={p.cpu >= 10}>{p.cpu}%</span>
      </div>
    {/each}
  </div>

  {#if rig}
    <footer class="status">
      <span>{rig}</span>
      <span>Linear axis, real seconds</span>
    </footer>
  {/if}

  {#if html}
    <div class="notes">
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
      {@html html}
    </div>
  {/if}
</section>

<style lang="scss">
  .race {
    margin-block: var(--space-lg) var(--space-xl);
    border: 1px solid var(--rx-border);
    background: var(--rx-panel);
    font-size: 0.875rem;
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-xs) var(--space-md);
    padding: 0.5rem 0.75rem;
    background: var(--rx-header);
    border-bottom: 1px solid var(--rx-border);

    .title {
      margin: 0;
      color: var(--rx-bright);
      font-size: 0.875rem;
      font-weight: 600;
    }
  }

  .clock {
    color: var(--rx-accent);
    font-variant-numeric: tabular-nums;
    font-size: 1.1rem;
  }

  .actions {
    display: flex;
    gap: 0.4rem;
    margin-left: auto;

    button {
      padding: 0.3rem 0.7rem;
      border: 1px solid var(--rx-border);
      background: var(--rx-control);
      color: var(--rx-bright);
      font: inherit;
      font-size: 0.8rem;
      cursor: pointer;

      &:hover:not(:disabled) {
        border-color: var(--rx-accent);
      }

      &:disabled {
        color: var(--rx-muted);
        cursor: default;
      }

      &:focus-visible {
        outline: 2px solid var(--rx-accent);
        outline-offset: 1px;
      }
    }
  }

  .row {
    display: grid;
    grid-template-columns: 7.5rem minmax(0, 1fr) 5.5rem 7rem 8rem 4.5rem;
    align-items: center;
    gap: 0 0.75rem;
    min-height: 2.25rem;
    padding: 0 0.75rem;
    border-bottom: 1px solid color-mix(in srgb, var(--rx-border) 60%, transparent);
  }

  .head {
    min-height: 1.75rem;
    color: var(--rx-dim);
    font-size: 0.75rem;
  }

  .name {
    color: var(--rx-bright);
  }

  .self {
    background: color-mix(in srgb, var(--rx-accent) 12%, transparent);

    .name {
      color: var(--rx-accent);
      font-weight: 600;
    }
  }

  .lane-head {
    position: relative;
    height: 100%;

    i {
      position: absolute;
      top: 50%;
      translate: -50% -50%;
      font-style: normal;
      font-variant-numeric: tabular-nums;
      font-size: 0.7rem;
    }
  }

  .lane {
    position: relative;
    height: 0.9rem;
    background: repeating-linear-gradient(90deg, var(--rx-border) 0 1px, transparent 1px calc(100% / 7));
    background-size: 100% 100%;
  }

  .fill {
    position: absolute;
    inset: 0 auto 0 0;
    background: color-mix(in srgb, var(--rx-dim) 45%, transparent);

    .self & {
      background: var(--rx-accent);
    }

    // Still going: stripes until it settles, and for Elisa that's forever
    &.open,
    .row:not(.settled) & {
      background-image: repeating-linear-gradient(-45deg, transparent 0 4px, color-mix(in srgb, var(--rx-bright) 18%, transparent) 4px 8px);
    }
  }

  .mark {
    position: absolute;
    top: -3px;
    bottom: -3px;
    width: 2px;
    margin-left: -1px;
    background: var(--rx-bright);

    &.done {
      background: var(--rx-accent);
      width: 3px;
    }
  }

  .num {
    font-variant-numeric: tabular-nums;
    font-size: 0.8rem;
    color: var(--rx-text);
    text-align: right;
    white-space: nowrap;
  }

  .pending {
    color: var(--rx-muted);
  }

  .never {
    color: var(--rx-bright);
  }

  .hot:not(.pending) {
    color: var(--rx-bright);
    font-weight: 600;
  }

  .memory {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.4rem;

    .gauge {
      height: 0.3rem;
      max-width: 50%;
      background: var(--rx-dim);
      transition: width 0.4s ease-out;

      .self & {
        background: var(--rx-accent);
      }
    }
  }

  .status {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.25rem 1rem;
    padding: 0.35rem 0.75rem;
    background: var(--rx-header);
    color: var(--rx-dim);
    font-size: 0.75rem;
  }

  .notes {
    padding: var(--space-md) var(--space-md) 0;
    border-top: 1px solid var(--rx-border);
    columns: 2 22rem;
    column-gap: var(--space-lg);

    :global(p) {
      break-inside: avoid;
      font-size: 0.9rem;
    }
  }

  @media (max-width: 760px) {
    .row {
      grid-template-columns: 1fr repeat(3, auto);
      grid-template-areas:
        'name up loaded cpu'
        'lane lane lane lane'
        'mem mem mem mem';
      gap: 0.3rem 0.75rem;
      padding-block: 0.5rem;
    }

    .head {
      grid-template-areas: 'name up loaded cpu';

      .lane-head,
      .c-mem {
        display: none;
      }
    }

    .name {
      grid-area: name;
    }

    .lane {
      grid-area: lane;
    }

    .memory {
      grid-area: mem;
      justify-content: flex-start;
      flex-direction: row-reverse;

      .gauge {
        max-width: 60%;
      }
    }

    .c-up {
      grid-area: up;
    }

    .c-loaded {
      grid-area: loaded;
    }

    .c-cpu {
      grid-area: cpu;
    }
  }
</style>
