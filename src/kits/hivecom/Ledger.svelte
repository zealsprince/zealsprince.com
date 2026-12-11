<script lang="ts">
  import { reveal } from '$/lib/client/reveal'

  interface Props {
    html?: string
  }

  const { html }: Props = $props()

  // A working model of the funding page's arithmetic. The sizes are made up
  // on purpose and carry no units, the real figures live on hivecom.net.
  type Status = 'planned' | 'active' | 'ended'

  const NEXT: Record<Status, Status> = { planned: 'active', active: 'ended', ended: 'planned' }

  let expenses = $state([
    { id: 'a', size: 46, status: 'active' as Status },
    { id: 'b', size: 22, status: 'active' as Status },
    { id: 'c', size: 18, status: 'planned' as Status },
    { id: 'd', size: 14, status: 'ended' as Status },
  ])

  let funding = $state(52)

  // Only active expenses make up the goal, the same rule FundingProgress uses
  const goal = $derived(expenses.filter(e => e.status === 'active').reduce((sum, e) => sum + e.size, 0))
  const balance = $derived(funding - goal)

  const status = $derived.by(() => {
    if (goal === 0)
      return 'Nothing active to pay for this month.'

    if (balance > 0)
      return `A surplus of ${Math.round((balance / goal) * 100)}% this month.`

    if (balance === 0)
      return 'We\'ve reached our monthly goal!'

    return `We still need ${Math.round((-balance / goal) * 100)}% to reach this month's goal.`
  })

  // The track is sized to the largest goal the model can reach, plus headroom
  const SCALE = 140
  const pct = (value: number) => `${Math.min(100, (value / SCALE) * 100)}%`

  function cycle(id: string) {
    expenses = expenses.map(e => (e.id === id ? { ...e, status: NEXT[e.status] } : e))
  }
</script>

<figure class="hc-ledger hc-band" data-width="wide" use:reveal>
  <div class="streams">
    <div class="stream">
      <span class="tag">in</span>
      <h3>Patreon</h3>
      <p>A cron job pulls the campaign every night and writes the month's total.</p>
    </div>
    <div class="stream">
      <span class="tag">in</span>
      <h3>Ko-fi</h3>
      <p>A webhook per donation adds it to the month, and credits points to the donor when their email matches a member.</p>
    </div>
  </div>

  <div class="month">
    <div class="meter" aria-hidden="true">
      <div class="goal" style:width={pct(goal)}>
        {#each expenses.filter(e => e.status === 'active') as e (e.id)}
          <span style:flex-grow={e.size}></span>
        {/each}
      </div>
      <div class="fill" style:width={pct(funding)}></div>
      <div class="line" style:left={pct(goal)}></div>
    </div>

    <label class="slider">
      <span>This month's funding</span>
      <input type="range" min="0" max={SCALE} bind:value={funding} />
    </label>

    <p class="status" aria-live="polite">{status}</p>
  </div>

  <div class="out">
    <span class="tag">out</span>
    <ul>
      {#each expenses as e (e.id)}
        <li>
          <button type="button" class={e.status} onclick={() => cycle(e.id)}>
            <span class="bar" style:width="{e.size * 2}%"></span>
            <span class="state">{e.status}</span>
          </button>
        </li>
      {/each}
    </ul>
    <p class="key">Tap one to move it along. Planned ones count from their start date, ended ones drop off.</p>
  </div>

  {#if html}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
    <figcaption>{@html html}</figcaption>
  {/if}
</figure>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .hc-ledger {
    margin: var(--space-lg) 0 var(--space-xl);
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr) minmax(0, 1fr);
    gap: var(--space-lg);
    align-items: center;
  }

  .tag {
    font-family: var(--font-family);
    font-size: 0.72rem;
    color: var(--color-link);
    text-transform: uppercase;
    letter-spacing: 0.12em;
  }

  .streams {
    display: grid;
    gap: var(--space-sm);
  }

  .stream {
    padding: var(--space-sm);
    border: 1px solid var(--hc-line);
    border-right: 2px solid var(--color-link);
    background: var(--hc-panel);

    h3 {
      font-size: 1.05rem;
    }

    p {
      margin: 0.3rem 0 0;
      font-size: 0.85rem;
      line-height: 1.5;
      text-align: start;
    }
  }

  // ── The month ──
  .meter {
    position: relative;
    height: 3.2rem;
    border: 1px solid var(--hc-line);
    background: var(--hc-panel);
  }

  .goal {
    position: absolute;
    inset: 0 auto 0 0;
    display: flex;
    gap: 2px;
    transition: width 0.4s ease;

    span {
      background: repeating-linear-gradient(
        -45deg,
        color-mix(in srgb, var(--color-text) 14%, transparent) 0 2px,
        transparent 2px 7px
      );
      border-right: 1px solid var(--hc-line);
    }
  }

  .fill {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 38%;
    background: var(--color-link);
    transition: width 0.2s ease;
  }

  .line {
    position: absolute;
    top: -0.5rem;
    bottom: -0.5rem;
    width: 2px;
    margin-left: -1px;
    background: var(--color-primary);
    transition: left 0.4s ease;

    &::before {
      content: 'goal';
      position: absolute;
      top: -1.2rem;
      left: 50%;
      translate: -50% 0;
      font-family: var(--font-family);
      font-size: 0.7rem;
      color: var(--color-primary);
    }
  }

  .slider {
    display: grid;
    gap: 0.3rem;
    margin-top: var(--space-md);
    font-family: var(--font-family);
    font-size: 0.78rem;

    input {
      width: 100%;
      accent-color: var(--color-link);
    }
  }

  .status {
    margin: var(--space-sm) 0 0;
    min-height: 3em;
    font-size: 1.1rem;
    line-height: 1.4;
    text-align: start;
    color: var(--color-primary);
  }

  // ── Out ──
  .out ul {
    margin: 0.3rem 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.4rem;
  }

  .out li {
    margin: 0;
  }

  .out button {
    display: flex;
    align-items: center;
    gap: var(--space-xs);
    width: 100%;
    padding: 0.35rem 0.5rem;
    border: 1px solid var(--hc-line);
    background: var(--hc-panel);
    color: var(--color-text);
    font-family: var(--font-family);
    font-size: 0.75rem;
    cursor: pointer;

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: 2px;
    }

    .bar {
      height: 0.6rem;
      background: var(--color-link);
      transition: background 0.2s ease;
    }

    .state {
      margin-left: auto;
    }

    &.planned .bar {
      background: none;
      outline: 1px dashed var(--color-link);
    }

    &.ended {
      opacity: 0.55;

      .bar {
        background: var(--hc-line);
      }
    }
  }

  .key {
    margin: var(--space-xs) 0 0;
    font-size: 0.8rem;
    line-height: 1.45;
    text-align: start;
    opacity: 0.75;
  }

  figcaption {
    grid-column: 1 / -1;
    font-size: 0.85rem;
    opacity: 0.8;

    :global(p) {
      margin: 0;
      text-align: start;
    }
  }

  @media (max-width: vars.$breakpoint-lg) {
    .hc-ledger {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-md);
    }

    .streams {
      grid-template-columns: 1fr 1fr;
    }
  }

  @media (max-width: vars.$breakpoint-sm) {
    .streams {
      grid-template-columns: 1fr;
    }
  }
</style>
