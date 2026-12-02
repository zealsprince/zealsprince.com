<script lang="ts">
  import { reveal } from '$/lib/client/reveal'
  import { rove } from '$/lib/client/roving'

  interface Era {
    name: string
    /** What it ran inside */
    host: string
    kicker?: string
    text: string
    href?: string
    cta?: string
  }

  interface Props {
    eras: Era[]
  }

  const { eras }: Props = $props()

  // The newest stop is selected first. Hover and focus only preview.
  // svelte-ignore state_referenced_locally
  let selected = $state(eras.length - 1)
  let preview: number | null = $state(null)

  const shown = $derived(preview ?? selected)

  function step(event: KeyboardEvent) {
    rove(event, {
      index: selected,
      count: eras.length,
      wrap: false,
      select: (index) => {
        selected = index
        preview = null
      },
    })
  }
</script>

<section class="lineage rx-field" data-width="wide" use:reveal>
  <div class="line" role="tablist" aria-label="Every version of this player" tabindex="-1" onkeydown={step} style:--count={eras.length}>
    {#each eras as era, index (era.name)}
      <button
        type="button"
        role="tab"
        class="stop"
        class:last={index === eras.length - 1}
        class:shown={index === shown}
        id="era-tab-{index}"
        aria-selected={index === selected}
        aria-controls="era-panel"
        tabindex={index === selected ? 0 : -1}
        onclick={() => (selected = index)}
        onpointerenter={() => (preview = index)}
        onpointerleave={() => (preview = null)}
      >
        <span class="marker" aria-hidden="true"></span>
        <span class="name">{era.name}</span>
        <span class="host">{era.host}</span>
      </button>
    {/each}
  </div>

  <!-- Every entry sits in one cell and only the shown one is visible, so the
       block is as tall as the longest entry and nothing jumps -->
  <div class="entries" id="era-panel" role="tabpanel" aria-labelledby="era-tab-{selected}">
    {#each eras as era, index (era.name)}
      <div class="entry" class:on={index === shown} inert={index !== shown}>
        {#if era.kicker}
          <p class="kicker">{era.kicker}</p>
        {/if}
        <p class="text">{era.text}</p>
        {#if era.href}
          <a class="cta" href={era.href}>{era.cta ?? 'Read more'}</a>
        {/if}
      </div>
    {/each}
  </div>
</section>

<style lang="scss">
  .lineage {
    margin-block: var(--space-md) var(--space-lg);
    font-size: 0.875rem;
  }

  // The stops share the width equally. Each draws the segment coming into it,
  // so the line reads left to right and the last segment can be the solid one.
  .line {
    display: grid;
    grid-template-columns: repeat(var(--count), minmax(0, 1fr));
    outline: none;
  }

  .stop {
    --dot: 0.75rem;

    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.1rem;
    min-width: 0;
    padding: 0 0.25rem 0.4rem;
    border: 0;
    background: none;
    color: var(--rx-dim);
    font: inherit;
    text-align: center;
    cursor: pointer;

    &:not(:first-child)::before {
      content: '';
      position: absolute;
      top: calc(var(--dot) / 2);
      right: 50%;
      width: 100%;
      height: 1px;
      background: var(--rx-border);
    }

    &.last::before {
      height: 2px;
      margin-top: -0.5px;
      background: var(--rx-accent);
    }

    &:hover,
    &.shown {
      color: var(--rx-bright);
    }

    &:focus-visible {
      outline: 2px solid var(--rx-accent);
      outline-offset: 2px;
    }
  }

  .marker {
    position: relative;
    z-index: 1;
    width: var(--dot);
    height: var(--dot);
    margin-bottom: 0.4rem;
    border: 1px solid var(--rx-dim);
    background: var(--rx-panel);
    transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;

    .last & {
      border-color: var(--rx-accent);
      background: var(--rx-accent);
    }

    .stop.shown & {
      border-color: var(--rx-accent);
      transform: scale(1.3);
    }
  }

  .name {
    font-weight: 600;
    line-height: 1.25;
  }

  .stop.last .name {
    color: var(--rx-accent);
  }

  .host {
    color: var(--rx-dim);
    font-size: 0.75rem;
  }

  .entries {
    display: grid;
    margin-top: var(--space-sm);
  }

  .entry {
    grid-area: 1 / 1;
    width: 100%;
    max-width: 48rem;
    margin-inline: auto;
    visibility: hidden;

    &.on {
      visibility: visible;
    }
  }

  .kicker {
    margin: 0;
    color: var(--rx-accent);
    font-size: 0.8rem;
  }

  .text {
    margin: 0.2rem 0 0;
    color: var(--rx-text);
    font-size: 0.95rem;
    line-height: 1.55;
    text-align: start;
  }

  .cta {
    display: inline-block;
    margin-top: 0.4rem;
    color: var(--rx-accent);
    font-weight: 600;
  }

  // On a phone the four stops keep one line with names only
  @media (max-width: 599px) {
    .host {
      display: none;
    }

    .name {
      font-size: 0.8rem;
    }

    .text {
      font-size: 0.9rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .marker {
      transition: none;
    }
  }
</style>
