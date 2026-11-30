<script lang="ts">
  import { reveal } from '$/lib/client/reveal'

  interface Figure {
    value: string
    label: string
    href?: string
  }

  interface Props {
    items?: Figure[]
  }

  const { items = [] }: Props = $props()
</script>

{#snippet body(item: Figure)}
  <strong>{item.value}</strong>
  <span class="label">{item.label}</span>
{/snippet}

<div class="figures" data-width="wide" use:reveal>
  {#each items as item (item.label)}
    {#if item.href}
      <a class="figure" href={item.href}>{@render body(item)}</a>
    {:else}
      <div class="figure">{@render body(item)}</div>
    {/if}
  {/each}
</div>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .figures {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    margin-block: var(--space-lg) var(--space-xl);
    border-block: 1px solid var(--color-secondary);
  }

  .figure {
    display: flex;
    flex-direction: column;
    gap: var(--space-2xs);
    padding: var(--space-md) var(--space-md) var(--space-md) 0;
    color: var(--color-text);

    & + & {
      padding-left: var(--space-md);
      border-left: 1px solid var(--color-secondary);
    }
  }

  strong {
    color: var(--color-primary);
    font-size: clamp(2.5rem, 6.5vw, 5.5rem);
    font-weight: var(--font-weight-light);
    line-height: 1;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    transition: color 0.2s ease;
  }

  .label {
    font-size: 0.8rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    opacity: 0.75;
  }

  /* The linked ones say so with an arrow on the label, not a colour, so the
     row stays one tone until you point at it. */
  a.figure .label::after {
    content: ' \2192';
  }

  a.figure:hover strong {
    color: var(--color-link);
  }

  @media (max-width: vars.$breakpoint-lg) {
    .figures {
      grid-template-columns: repeat(2, 1fr);
    }

    .figure:nth-child(odd) {
      padding-left: 0;
      border-left: none;
    }

    .figure:nth-child(n + 3) {
      border-top: 1px solid var(--color-secondary);
    }
  }
</style>
