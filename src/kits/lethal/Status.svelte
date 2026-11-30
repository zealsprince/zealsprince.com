<script lang="ts">
  import type { System } from './Board.svelte'
  import { reveal } from '$/lib/client/reveal'
  import Board from './Board.svelte'

  interface Props {
    id?: string
    name: string
    image?: string
    alt?: string
    summary?: string
    since?: string
    systems?: System[]
    recovery?: string
    href?: string
    cta?: string
    html?: string
  }

  const {
    id,
    name,
    image,
    alt = '',
    summary,
    since,
    systems = [],
    recovery,
    href,
    cta = 'Read more',
    html,
  }: Props = $props()

  const meta = $derived([
    { label: 'Since', value: since },
  ].filter(item => item.value))
</script>

<section {id} class="status" data-width="full" use:reveal>
  <span class="lc-tape edge" aria-hidden="true"></span>

  <div class="inner">
    <header class="head">
      {#if image}
        <img class="icon" src={image} {alt} width="256" height="256" loading="lazy" decoding="async" />
      {/if}

      <div class="title">
        <p class="lc-label">Ship status board</p>
        <h2>{name}</h2>
        {#if summary}
          <p class="summary">{summary}</p>
        {/if}
      </div>

      {#if meta.length}
        <dl class="meta">
          {#each meta as item (item.label)}
            <div>
              <dt class="lc-label">{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          {/each}
        </dl>
      {/if}
    </header>

    <div class="layout">
      <Board {systems} {recovery} />

      <div class="notes">
        {#if html}
          <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
          {@html html}
        {/if}

        {#if href}
          <a class="cta" {href}>&gt; {cta}</a>
        {/if}
      </div>
    </div>
  </div>

  <span class="lc-tape edge" aria-hidden="true"></span>
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .status {
    scroll-margin-top: var(--chrome-height);
    margin-block: 0 var(--space-2xl);
    background: #070504;
  }

  :global(:root.light) .status {
    background: #e2dac8;
  }

  .edge {
    height: 0.9rem;
  }

  .inner {
    max-width: var(--page-max);
    margin-inline: auto;
    padding: var(--space-xl) var(--gutter);
  }

  // ── Header ──

  .head {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: var(--space-md);
    align-items: end;
    padding-bottom: var(--space-md);
    border-bottom: 1px solid var(--lc-line);
  }

  .icon {
    display: block;
    width: 6.5rem;
    height: auto;
    aspect-ratio: 1;
    border: 1px solid var(--lc-line);
  }

  .title p {
    margin: 0;
  }

  .title h2 {
    margin: 0.2rem 0 0.4rem;
    font-size: 4rem;
    color: var(--color-link);
    text-shadow: var(--lc-glow);
  }

  .summary {
    color: var(--color-primary);
  }

  .meta {
    display: flex;
    gap: var(--space-md);
    margin: 0;

    div {
      display: grid;
      gap: 0.15rem;
    }

    dd {
      margin: 0;
      color: var(--color-primary);
    }
  }

  .layout {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
    gap: var(--space-lg);
    margin-top: var(--space-lg);
    align-items: start;
  }

  // ── Notes ──

  .notes :global(p:first-child) {
    margin-top: 0;
  }

  .cta {
    display: inline-block;
    font-family: var(--lc-display);
    font-size: 1.5rem;
    text-transform: uppercase;
    color: var(--color-link);
  }

  @media (max-width: vars.$breakpoint-lg) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }

    .head {
      grid-template-columns: auto minmax(0, 1fr);
    }

    .meta {
      grid-column: 1 / -1;
    }
  }

  @media (max-width: vars.$breakpoint-md) {
    .inner {
      padding-block: var(--space-lg);
    }

    .icon {
      width: 4.5rem;
    }

    .title h2 {
      font-size: 2.8rem;
    }
  }
</style>
