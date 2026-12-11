<script lang="ts">
  import { reveal } from '$/lib/client/reveal'
  import { rove } from '$/lib/client/roving'
  import { ChevronLeft, ChevronRight } from '@lucide/svelte'

  interface Node {
    id: string
    name: string
    sub?: string
  }

  interface Layer {
    name: string
    nodes: Node[]
  }

  interface Step {
    /** Node ids this step passes through */
    nodes: string[]
    text: string
  }

  interface Flow {
    name: string
    steps: Step[]
  }

  interface Props {
    layers: Layer[]
    flows: Flow[]
  }

  const { layers, flows }: Props = $props()

  let flowIndex = $state(0)
  let stepIndex = $state(0)

  const flow = $derived(flows[flowIndex])
  const step = $derived(flow.steps[stepIndex])
  const hot = $derived(new Set(step.nodes))

  // Nodes an earlier step already went through stay marked, so the path
  // builds up on the map as you follow it
  const visited = $derived(new Set(flow.steps.slice(0, stepIndex).flatMap(s => s.nodes)))

  function pickFlow(index: number) {
    flowIndex = index
    stepIndex = 0
  }

  function stepFlows(event: KeyboardEvent) {
    rove(event, { index: flowIndex, count: flows.length, select: pickFlow })
  }
</script>

<section class="arch rx-band" data-width="wide" use:reveal>
  <div class="flows" role="tablist" aria-label="Flows through rox" tabindex="-1" onkeydown={stepFlows}>
    {#each flows as item, index (item.name)}
      <button
        type="button"
        role="tab"
        id="arch-flow-{index}"
        aria-selected={index === flowIndex}
        aria-controls="arch-panel"
        tabindex={index === flowIndex ? 0 : -1}
        onclick={() => pickFlow(index)}
      >{item.name}</button>
    {/each}
  </div>

  <div class="body" id="arch-panel" role="tabpanel" aria-labelledby="arch-flow-{flowIndex}">
    <!-- The map is a picture of the same thing the step says in words -->
    <div class="map" aria-hidden="true">
      {#each layers as layer (layer.name)}
        <div class="layer">
          <p class="layer-name">{layer.name}</p>
          <ul>
            {#each layer.nodes as node (node.id)}
              <li class:hot={hot.has(node.id)} class:visited={!hot.has(node.id) && visited.has(node.id)}>
                <span class="name">{node.name}</span>
                {#if node.sub}
                  <span class="sub">{node.sub}</span>
                {/if}
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>

    <div class="walk">
      <!-- Every step of every flow sits in the same cell and only the current
           one shows, so the slot is as tall as the longest step and switching
           never moves anything -->
      <div class="slot" aria-live="polite">
        {#each flows as f, fi (f.name)}
          {#each f.steps as item, si (si)}
            <p class:current={fi === flowIndex && si === stepIndex}>{item.text}</p>
          {/each}
        {/each}
      </div>

      <div class="controls">
        <button type="button" class="nav" aria-label="Previous step" onclick={() => stepIndex--} disabled={stepIndex === 0}>
          <ChevronLeft size={16} aria-hidden="true" />
        </button>

        <div class="ticks">
          {#each flow.steps as _, index (index)}
            <button
              type="button"
              class:on={index === stepIndex}
              class:done={index < stepIndex}
              aria-label="Step {index + 1} of {flow.steps.length}"
              aria-current={index === stepIndex ? 'step' : undefined}
              onclick={() => (stepIndex = index)}
            ></button>
          {/each}
        </div>

        <button type="button" class="nav" aria-label="Next step" onclick={() => stepIndex++} disabled={stepIndex === flow.steps.length - 1}>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</section>

<style lang="scss">
  .arch {
    margin-block: var(--space-md) var(--space-xl);
    border: 1px solid var(--rx-border);
    background: var(--rx-panel);
    font-size: 0.875rem;
  }

  // Equal segments that wrap a whole row at a time, never sideways
  .flows {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr));
    background: var(--rx-header);
    border-bottom: 1px solid var(--rx-border);
    outline: none;

    button {
      padding: 0.45rem 0.6rem;
      border: 0;
      border-bottom: 2px solid transparent;
      margin-bottom: -1px;
      background: none;
      color: var(--rx-dim);
      font: inherit;
      font-size: 0.8rem;
      font-weight: 600;
      text-align: left;
      cursor: pointer;
      transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease;

      &:hover {
        background: var(--rx-control);
        color: var(--rx-bright);
      }

      &[aria-selected='true'] {
        border-bottom-color: var(--rx-accent);
        background: var(--rx-panel);
        color: var(--rx-bright);
      }

      &:focus-visible {
        outline: 2px solid var(--rx-accent);
        outline-offset: -2px;
      }
    }
  }

  .body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(16rem, 22rem);
    gap: 0.75rem;
    padding: 0.75rem;
  }

  // Four panels in a row on a wide screen, two by two below that
  .map {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.5rem;
    align-items: start;
  }

  .layer {
    container-type: inline-size;
    border: 1px solid var(--rx-border);
    background: var(--rx-root);

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
  }

  .layer-name {
    margin: 0;
    padding: 0.2rem 0.5rem;
    background: var(--rx-header);
    border-bottom: 1px solid var(--rx-border);
    color: var(--rx-dim);
    font-size: 0.7rem;
  }

  li {
    margin: 0;
  }

  .layer li {
    display: flex;
    align-items: baseline;
    gap: 0.4rem;
    padding: 0.2rem 0.5rem;
    border-left: 3px solid transparent;
    transition: background 0.25s ease, border-color 0.25s ease;

    &.visited {
      border-left-color: color-mix(in srgb, var(--rx-accent) 45%, transparent);

      .name {
        color: var(--rx-bright);
      }
    }

    &.hot {
      border-left-color: var(--rx-accent);
      background: color-mix(in srgb, var(--rx-accent) 20%, var(--rx-root));

      .name {
        color: var(--rx-bright);
      }
    }
  }

  .name {
    color: var(--rx-text);
    font-size: 0.8rem;
    font-weight: 600;
    line-height: 1.35;
  }

  // The sub-line only shows where a panel is wide enough to hold it on the
  // same line as the name, so a node is never more than one line
  .sub {
    display: none;
    color: var(--rx-dim);
    font-size: 0.7rem;
    white-space: nowrap;
  }

  @container (min-width: 19rem) {
    .sub {
      display: inline;
    }
  }

  .walk {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-width: 0;
  }

  .slot {
    display: grid;
    padding-left: 0.75rem;
    border-left: 2px solid var(--rx-accent);

    p {
      grid-area: 1 / 1;
      margin: 0;
      color: var(--rx-bright);
      font-size: 0.875rem;
      line-height: 1.5;
      text-align: start;
      visibility: hidden;

      &.current {
        visibility: visible;
      }
    }
  }

  .controls {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-top: auto;
  }

  .nav {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    padding: 0;
    border: 1px solid var(--rx-border);
    background: var(--rx-root);
    color: var(--rx-bright);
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

  .ticks {
    display: flex;
    flex: 1;
    gap: 0.3rem;

    // A tall hit area round a thin tick
    button {
      flex: 1;
      height: 1.5rem;
      padding: 0;
      border: 0;
      background: linear-gradient(var(--rx-border), var(--rx-border)) center / 100% 3px no-repeat;
      cursor: pointer;

      &.done {
        background-image: linear-gradient(color-mix(in srgb, var(--rx-accent) 45%, transparent), color-mix(in srgb, var(--rx-accent) 45%, transparent));
      }

      &.on {
        background-image: linear-gradient(var(--rx-accent), var(--rx-accent));
      }

      &:focus-visible {
        outline: 2px solid var(--rx-accent);
        outline-offset: 1px;
      }
    }
  }

  @media (max-width: 1199px) {
    .map {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  // The step goes under the map once the two can't sit side by side
  @media (max-width: 759px) {
    .body {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: 599px) {
    .body {
      padding: 0.5rem;
    }

    .flows button {
      padding: 0.45rem 0.5rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .flows button,
    .layer li {
      transition: none;
    }
  }
</style>
