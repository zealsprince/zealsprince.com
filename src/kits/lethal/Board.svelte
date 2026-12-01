<script lang="ts" module>
  export interface System {
    name: string
    /** Short readout while failed */
    fault: string
    /** What the malfunction does, in full */
    effect: string
  }
</script>

<script lang="ts">
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { onMount, untrack } from 'svelte'

  interface Props {
    systems?: System[]
    recovery?: string
  }

  const { systems = [], recovery }: Props = $props()

  // ── Board state ──

  // The system list is fixed content, so one read at mount is all it needs
  const count = untrack(() => systems.length)

  let faults: boolean[] = $state(Array.from<boolean>({ length: count }).fill(false))
  const glitching: boolean[] = $state(Array.from<boolean>({ length: count }).fill(false))
  let log: string[] = $state(['> all systems nominal'])

  const anyFault = $derived(faults.some(Boolean))

  let reduced = false
  let faultedAt = 0
  let clearedAt = 0

  function write(line: string) {
    log = [...log, `> ${line}`].slice(-4)
  }

  function trip(index: number) {
    if (faults[index])
      return

    const wasClear = !anyFault

    faults[index] = true
    faultedAt = performance.now()
    write(`malfunction: ${systems[index].name.toLowerCase()}`)

    if (wasClear)
      write('repair bot spawned in the dungeon')

    if (reduced)
      return

    glitching[index] = true
    setTimeout(() => (glitching[index] = false), 900)
  }

  function repair(by: 'you' | 'crew') {
    if (!anyFault)
      return

    faults = faults.map(() => false)
    clearedAt = performance.now()
    write(by === 'you' ? 'you brought the repair bot back, all clear' : 'crew brought the repair bot back, all clear')
  }

  // ── Idle demo ──
  // While the board is on screen it runs a day on its own: something fails,
  // sits there for a while, then the crew sorts it. Pressing anything restarts
  // the clock so it never fights the visitor.

  const QUIET_MS = 4500
  const FAULT_MS = 9000

  let board: HTMLElement | undefined = $state()

  function tick() {
    const now = performance.now()

    if (!anyFault && now - clearedAt > QUIET_MS) {
      trip(Math.floor(Math.random() * systems.length))
      return
    }

    if (anyFault && now - faultedAt > FAULT_MS)
      repair('crew')
  }

  function touched() {
    clearedAt = performance.now()
    faultedAt = performance.now()
  }

  function fail(index: number) {
    touched()
    trip(index)
  }

  function bringBack() {
    touched()
    repair('you')
  }

  onMount(() => {
    reduced = prefersReducedMotion()

    if (reduced || !board || !systems.length)
      return

    let timer: ReturnType<typeof setInterval> | undefined
    let onScreen = false

    function sync() {
      const run = onScreen && !document.hidden

      if (run && !timer) {
        clearedAt = performance.now() - QUIET_MS + 1500
        timer = setInterval(tick, 750)
      }
      else if (!run && timer) {
        clearInterval(timer)
        timer = undefined
      }
    }

    const observer = new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting
      sync()
    }, { threshold: 0.3 })

    observer.observe(board)
    document.addEventListener('visibilitychange', sync)

    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      clearInterval(timer)
    }
  })
</script>

  <div class="board lc-crt" bind:this={board}>
    <div class="systems">
      {#each systems as system, i (system.name)}
        <article class="sys" class:fault={faults[i]} class:glitch={glitching[i]}>
          <header class="sys-head">
            <span class="lamp" aria-hidden="true"></span>
            <h3>{system.name}</h3>
            <span class="state">{faults[i] ? 'Fault' : 'Nominal'}</span>
          </header>

          <!-- Both readings are set and one shown, so the panel is always the height of the taller -->
          <p class="readout either">
            <span class:shown={!faults[i]}>Operating normally</span>
            <span class:shown={faults[i]}>{system.fault}</span>
          </p>
          <p class="effect">{system.effect}</p>

          <button type="button" class="trip" disabled={faults[i]} onclick={() => fail(i)}>
            {faults[i] ? 'Failed' : 'Fail this system'}
          </button>
        </article>
      {/each}
    </div>

    <div class="recovery" class:needed={anyFault}>
      <div class="bot">
        <p class="lc-label">Repair bot</p>
        <p class="bot-state either">
          <span class:shown={!anyFault}>Not needed today</span>
          <span class:shown={anyFault}>In the dungeon, waiting</span>
        </p>
        {#if recovery}
          <p class="bot-note">{recovery}</p>
        {/if}
      </div>

      <button type="button" class="fix" disabled={!anyFault} onclick={bringBack}>
        Bring it back
      </button>
    </div>

    <ol class="log" aria-live="polite">
      {#each log as line, i (`${i}-${line}`)}
        <li>{line}</li>
      {/each}
    </ol>
  </div>

<style lang="scss">
  @use "@/vars.scss" as vars;

  // ── Board ──

  .board {
    position: relative;
    isolation: isolate;
    padding: var(--space-md);
    border: 1px solid var(--lc-line);
    background: var(--lc-panel-solid);
  }

  .systems {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
    gap: var(--space-sm);
  }

  .sys {
    display: flex;
    flex-direction: column;
    gap: var(--space-2xs);
    padding: var(--space-sm);
    border: 1px solid var(--lc-line);
    transition: border-color 0.3s ease, background-color 0.3s ease;

    p {
      margin: 0;
    }
  }

  .sys-head {
    display: flex;
    align-items: center;
    gap: var(--space-2xs);
  }

  .sys h3 {
    flex: 1;
    margin: 0;
    font-size: 1.7rem;
    line-height: 1;
  }

  .lamp {
    flex: none;
    width: 0.8rem;
    height: 0.8rem;
    border-radius: 50%;
    background: #c9b48f;
    box-shadow: 0 0 6px rgb(201 180 143 / 0.6);
  }

  .state {
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--lc-dim);
  }

  .readout {
    font-family: var(--lc-display);
    font-size: 1.25rem;
    line-height: 1.1;
    color: var(--color-primary);
    min-height: 2.2em;
  }

  // A line that reads one of two things. Both sit in the same cell, so the
  // line takes the taller one's height and a failing system never moves the
  // board.
  .either {
    display: grid;

    span {
      grid-area: 1 / 1;
      visibility: hidden;
    }

    .shown {
      visibility: visible;
    }
  }

  .effect {
    font-size: 0.82rem;
    line-height: 1.6;
    color: var(--color-text);
  }

  .fault {
    border-color: var(--color-link);
    background: color-mix(in srgb, var(--color-link) 12%, transparent);

    .lamp {
      background: var(--color-link);
      box-shadow: 0 0 10px var(--color-link);
    }

    .state,
    .readout {
      color: var(--color-link);
    }
  }

  button {
    font: inherit;
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 0.55rem 0.8rem;
    border: 1px solid currentColor;
    background: transparent;
    color: var(--color-primary);
    cursor: pointer;

    &:hover:not(:disabled) {
      background: var(--color-primary);
      color: var(--lc-panel-solid);
    }

    &:disabled {
      opacity: 0.45;
      cursor: default;
    }
  }

  .trip {
    align-self: flex-start;
    margin-top: auto;
  }

  .recovery {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-md);
    margin-top: var(--space-sm);
    padding: var(--space-sm);
    border: 1px dashed var(--lc-line);

    p {
      margin: 0;
    }
  }

  .bot {
    display: grid;
    gap: 0.25rem;
  }

  .bot-state {
    font-family: var(--lc-display);
    font-size: 1.35rem;
    line-height: 1;
    color: var(--color-primary);
  }

  .bot-note {
    font-size: 0.8rem;
    color: var(--lc-dim);
    max-width: 46ch;
  }

  .needed {
    border-style: solid;
    border-color: var(--lc-hazard);

    .bot-state {
      color: var(--lc-hazard);
    }

    .fix {
      flex: none;
      border-color: var(--lc-hazard);
      color: var(--lc-hazard);

      &:hover {
        background: var(--lc-hazard);
        color: var(--lc-hazard-ink);
      }
    }
  }

  .log {
    margin: var(--space-sm) 0 0;
    padding: 0;
    list-style: none;
    font-size: 0.76rem;
    line-height: 1.7;
    color: var(--lc-dim);

    // Always four lines tall, and a line too long for the board is cut
    // short, so the log filling up never moves what is under it
    height: calc(4 * 1.7em);
    overflow: hidden;

    li {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    li:last-child {
      color: var(--color-primary);
    }
  }

  // ── Paper ──
  // Printed, the board is a checklist: square boxes, a stamp for a fault.

  :global(:root.light) .board {
    box-shadow: 0 18px 36px -26px rgb(40 25 10 / 0.6);
  }

  :global(:root.light) .lamp {
    border-radius: 0;
    background: transparent;
    border: 2px solid var(--color-text);
    box-shadow: none;
  }

  :global(:root.light) .fault .lamp {
    background: var(--color-link);
    border-color: var(--color-link);
    box-shadow: none;
  }

  :global(:root.light) .needed {
    --lc-hazard: #8a5a00;
  }

  // ── Motion ──
  // A failing panel dips twice in just under a second, then holds. The lamp
  // pulses slowly rather than blinking.

  :global(.reveal) .glitch {
    animation: dip 0.9s steps(1) both;
  }

  :global(.reveal:root.dark) .fault .lamp {
    animation: pulse 1.8s ease-in-out infinite;
  }

  @keyframes dip {
    0%, 30%, 60%, 100% { opacity: 1; translate: 0 0; }
    15% { opacity: 0.55; translate: 2px 0; }
    45% { opacity: 0.7; translate: -1px 0; }
  }

  @keyframes pulse {
    50% { opacity: 0.45; }
  }

  @media (max-width: vars.$breakpoint-md) {
    .recovery {
      flex-direction: column;
      align-items: stretch;
    }

    .board {
      padding: var(--space-sm);
    }
  }
</style>
