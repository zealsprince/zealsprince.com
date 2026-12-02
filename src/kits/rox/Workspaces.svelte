<script lang="ts">
  import { reveal } from '$/lib/client/reveal'

  interface Shot {
    name: string
    dark: string
    /** Light theme counterpart, when the look has one worth showing */
    light?: string
    note?: string
  }

  interface Props {
    shots: Shot[]
    html?: string
  }

  const { shots, html }: Props = $props()

  let index = $state(0)

  const current = $derived(shots[index])

  function go(step: number) {
    index = (index + step + shots.length) % shots.length
  }

  function onKey(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft')
      go(-1)

    else if (event.key === 'ArrowRight')
      go(1)
  }
</script>

<section class="workspaces rx-field" data-width="wide" use:reveal>
  {#if html}
    <div class="idea">
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
      {@html html}
    </div>
  {/if}

  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div class="carousel" role="group" aria-roledescription="carousel" aria-label="Workspaces" tabindex="0" onkeydown={onKey}>
    <!-- Every shot stays in the stack so a step is a crossfade, not a load -->
    <div class="frame">
      {#each shots as shot, i (shot.name)}
        <div class="slide" class:on={i === index} aria-hidden={i !== index}>
          <img class:dark-only={!!shot.light} src={shot.dark} alt="rox in the {shot.name} workspace" width="1024" height="633" loading="lazy" decoding="async" />
          {#if shot.light}
            <img class="light-only" src={shot.light} alt="rox in the {shot.name} workspace" width="1024" height="633" loading="lazy" decoding="async" />
          {/if}
        </div>
      {/each}

      <button type="button" class="step prev" aria-label="Previous workspace" onclick={() => go(-1)}>&lsaquo;</button>
      <button type="button" class="step next" aria-label="Next workspace" onclick={() => go(1)}>&rsaquo;</button>
    </div>

    <div class="bar">
      <p class="caption" aria-live="polite">
        <strong>{current.name}</strong>
        {#if current.note}
          <span>{current.note}</span>
        {/if}
      </p>

      <div class="picks">
        {#each shots as shot, i (shot.name)}
          <button type="button" class:on={i === index} aria-label={shot.name} aria-pressed={i === index} onclick={() => (index = i)}></button>
        {/each}
      </div>
    </div>
  </div>
</section>

<style lang="scss">
  .workspaces {
    margin-block: var(--space-md) var(--space-xl);
  }

  // Same box as the carousel, so the line starts on the screenshot's edge
  .idea {
    max-width: 62rem;
    margin: 0 auto var(--space-sm);

    :global(p) {
      margin: 0;
    }
  }

  .carousel {
    max-width: 62rem;
    margin-inline: auto;

    &:focus-visible {
      outline: 2px solid var(--rx-accent);
      outline-offset: 6px;
    }
  }

  .frame {
    position: relative;
    aspect-ratio: 1024 / 633;
    border: 1px solid var(--rx-border);
    background: var(--rx-panel);
    overflow: hidden;
  }

  .slide {
    position: absolute;
    inset: 0;
    opacity: 0;
    transition: opacity 0.35s ease;

    &.on {
      opacity: 1;
    }

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .step {
    position: absolute;
    top: 50%;
    width: 2.5rem;
    height: 2.5rem;
    translate: 0 -50%;
    display: grid;
    place-items: center;
    padding: 0 0 0.15em;
    border: 1px solid var(--rx-border);
    background: color-mix(in srgb, var(--rx-root) 82%, transparent);
    font: inherit;
    font-size: 1.6rem;
    line-height: 1;
    color: var(--rx-bright);
    cursor: pointer;
    opacity: 0;
    transition:
      opacity 0.2s ease,
      color 0.15s ease,
      border-color 0.15s ease;

    &:hover,
    &:focus-visible {
      border-color: var(--rx-accent);
      color: var(--rx-accent);
    }

    &.prev {
      left: var(--space-xs);
    }

    &.next {
      right: var(--space-xs);
    }
  }

  .frame:hover .step,
  .step:focus-visible,
  .carousel:focus-visible .step {
    opacity: 1;
  }

  .bar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-md);
    padding-top: var(--space-xs);
  }

  // Two lines reserved, so a long note does not move what is under it
  .caption {
    margin: 0;
    min-height: 3em;
    font-size: 0.9rem;
    line-height: 1.5;
    text-align: left;
    color: var(--rx-dim);

    strong {
      margin-right: 0.6em;
      color: var(--rx-bright);
      font-weight: 600;
    }
  }

  .picks {
    flex: none;
    display: flex;
    gap: 0.35rem;
    padding-top: 0.45rem;

    button {
      width: 1.4rem;
      height: 0.6rem;
      padding: 0;
      border: 0;
      background: var(--rx-border);
      cursor: pointer;
      transition: background-color 0.15s ease;

      &:hover {
        background: var(--rx-muted);
      }

      &.on {
        background: var(--rx-accent);
      }

      &:focus-visible {
        outline: 2px solid var(--rx-accent);
        outline-offset: 2px;
      }
    }
  }

  // No hover on touch, so the arrows are always there
  @media (hover: none) {
    .step {
      opacity: 1;
    }
  }

  @media (max-width: 600px) {
    .bar {
      flex-direction: column;
      gap: var(--space-2xs);
    }

    .picks {
      padding-top: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .slide,
    .step {
      transition: none;
    }
  }
</style>
