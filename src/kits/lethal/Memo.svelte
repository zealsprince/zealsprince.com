<script lang="ts">
  import { reveal } from '$/lib/client/reveal'

  interface Props {
    to: string
    /** The subject line, rendered as the section heading */
    re: string
    filed?: string
    html?: string
  }

  const { to, re, filed, html }: Props = $props()

  const fields = $derived([
    { label: 'To', value: to },
    ...(filed ? [{ label: 'Filed', value: filed }] : []),
  ])
</script>

<section class="memo" data-width="wide" use:reveal>
  <header class="head">
    <p class="kind" aria-hidden="true">Memo</p>

    <dl class="fields">
      {#each fields as field (field.label)}
        <div class="field">
          <dt class="lc-label">{field.label}</dt>
          <dd>{field.value}</dd>
        </div>
      {/each}
    </dl>

    <span class="lc-tape tape" aria-hidden="true"></span>
  </header>

  <div class="body">
    <p class="lc-label re">Re</p>
    <h2>{re}</h2>

    {#if html}
      <div class="copy">
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
        {@html html}
      </div>
    {/if}
  </div>
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .memo {
    display: grid;
    grid-template-columns: minmax(11rem, 0.32fr) minmax(0, 1fr);
    margin-block: 0 var(--space-2xl);
    border: 1px solid var(--lc-line);
    background: var(--lc-panel);
  }

  .head {
    display: flex;
    flex-direction: column;
    gap: var(--space-sm);
    padding: var(--space-md);
    border-right: 1px solid var(--lc-line);
  }

  .kind {
    margin: 0;
    font-family: var(--lc-display);
    font-size: 4rem;
    line-height: 0.8;
    text-transform: uppercase;
    color: var(--color-link);
    text-shadow: var(--lc-glow);
  }

  .fields {
    display: grid;
    margin: 0;
  }

  .field {
    display: grid;
    gap: 0.15rem;
    padding-block: 0.55rem;
    border-bottom: 1px dashed var(--lc-line);
  }

  dd {
    margin: 0;
    color: var(--color-primary);
  }

  .tape {
    height: 0.6rem;
    margin-top: auto;
  }

  .body {
    padding: var(--space-md) var(--space-lg) var(--space-sm);
    max-width: calc(var(--measure) + 2 * var(--space-lg));
  }

  .re {
    margin: 0;
  }

  // The markdown h2 hooks give the size and face; the section hands the gap
  // above it to the memo frame instead.
  .body h2 {
    margin: 0.2rem 0 var(--space-md);
  }

  .copy :global(p:first-child) {
    color: var(--color-primary);
    font-size: 1.02rem;
  }

  // Carbon copy: a typed form with a hairline second impression
  :global(:root.light) .memo {
    box-shadow:
      4px 4px 0 -1px var(--color-background),
      4px 4px 0 0 rgb(42 34 25 / 0.35);
  }

  @media (max-width: vars.$breakpoint-md) {
    .memo {
      grid-template-columns: minmax(0, 1fr);
    }

    .head {
      border-right: none;
      border-bottom: 1px solid var(--lc-line);
    }

    .kind {
      font-size: 3rem;
    }

    .fields {
      grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
      column-gap: var(--space-sm);
    }

    .body {
      padding: var(--space-md) var(--space-md) var(--space-xs);
    }
  }
</style>
