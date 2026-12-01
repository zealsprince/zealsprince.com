<script lang="ts" module>
  export interface Field {
    label: string
    value: string
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte'
  import { reveal } from '$/lib/client/reveal'

  // The frame every mod on the page sits in: a strip of tape, the same header
  // with the mod's icon, name, line and facts, then whatever the mod shows of
  // itself. A new mod's block wraps its body in this and gets the rest.
  interface Props {
    id?: string
    /** What kind of record this is, above the name: "Creature file" */
    kicker: string
    name: string
    image?: string
    alt?: string
    summary?: string
    /** The facts along the header, the same few for every mod */
    fields?: Field[]
    children: Snippet
  }

  const { id, kicker, name, image, alt = '', summary, fields = [], children }: Props = $props()
</script>

<section {id} class="lc-mod" data-width="full" use:reveal>
  <span class="lc-tape edge" aria-hidden="true"></span>

  <div class="inner">
    <header class="head">
      {#if image}
        <img class="icon" src={image} {alt} width="256" height="256" loading="lazy" decoding="async" />
      {/if}

      <div class="title">
        <p class="lc-label">{kicker}</p>
        <h2>{name}</h2>
        {#if summary}
          <p class="summary">{summary}</p>
        {/if}
      </div>

      {#if fields.length}
        <dl class="meta">
          {#each fields as field (field.label)}
            <div>
              <dt class="lc-label">{field.label}</dt>
              <dd>{field.value}</dd>
            </div>
          {/each}
        </dl>
      {/if}
    </header>

    {@render children()}
  </div>

  <span class="lc-tape edge closing" aria-hidden="true"></span>
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .lc-mod {
    scroll-margin-top: var(--chrome-height);
    margin-block: 0 var(--space-2xl);
    background: #070504;
  }

  :global(:root.light) .lc-mod {
    background: #e2dac8;
  }

  // Mods in a row share one band: no gap between them, and one strip of tape
  // where they meet instead of two
  .lc-mod:has(+ :global(.lc-mod)) {
    margin-bottom: 0;

    .closing {
      display: none;
    }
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
    margin-bottom: var(--space-lg);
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

  // The facts drop under the title as one ruled row
  @media (max-width: vars.$breakpoint-lg) {
    .head {
      grid-template-columns: auto minmax(0, 1fr);
    }

    .meta {
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr));
      gap: var(--space-xs) var(--space-md);
      padding-top: var(--space-sm);
      border-top: 1px dashed var(--lc-line);
    }
  }

  // On a phone the icon keeps to the name's line, and the summary takes the
  // full width under both
  @media (max-width: vars.$breakpoint-md) {
    .inner {
      padding-block: var(--space-lg);
    }

    .head {
      align-items: center;
      gap: var(--space-sm);
      margin-bottom: var(--space-md);
    }

    .icon {
      width: 4rem;
    }

    .title {
      display: contents;

      .lc-label {
        grid-column: 2;
        align-self: end;
      }

      h2 {
        grid-column: 2;
        align-self: start;
        margin: 0;
        font-size: 2.6rem;
        line-height: 1;
      }
    }

    .icon {
      grid-row: 1 / span 2;
    }

    .summary {
      grid-column: 1 / -1;
    }
  }
</style>
