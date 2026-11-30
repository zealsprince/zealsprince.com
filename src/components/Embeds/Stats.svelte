<script lang="ts">
  import { accentStyle, resolveAccent } from '$/lib/accents'
  import { reveal } from '$/lib/client/reveal'

  interface Stat {
    value: string
    label: string
    href?: string
  }

  interface Props {
    items?: Stat[]
    /** Key into the accent map, or a colour. Falls back to the page link colour. */
    accent?: string
  }

  const { items = [], accent }: Props = $props()

  const style = $derived(accentStyle(resolveAccent(accent)))
</script>

{#snippet body(item: Stat)}
  <strong>{item.value}</strong>
  <span>{item.label}</span>
{/snippet}

<div class="stats" {style} use:reveal>
  {#each items as item (item.label)}
    {#if item.href}
      <a class="stat" href={item.href}>{@render body(item)}</a>
    {:else}
      <div class="stat">{@render body(item)}</div>
    {/if}
  {/each}
</div>

<style lang="scss">
  .stats {
    --accent: var(--accent-light, var(--color-link));

    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
    gap: var(--space-sm);
    margin-block: var(--space-lg) var(--space-xl);
  }

  :global(:root.dark) .stats {
    --accent: var(--accent-dark, var(--color-link));
  }

  .stat {
    display: flex;
    flex-direction: column;
    gap: var(--space-3xs);
    padding: var(--space-sm) var(--space-md);
    border: 1px solid color-mix(in srgb, var(--color-secondary) 70%, transparent);
    border-radius: var(--border-radius);
    background: color-mix(in srgb, var(--color-background) 60%, transparent);
    color: var(--color-text);
    text-decoration: none;
    transition:
      border-color 0.2s ease,
      transform 0.2s ease;

    strong {
      font-size: calc(var(--font-size-md) * 1.1);
      font-weight: var(--font-weight-light);
      line-height: 1;
      color: var(--accent);
    }

    span {
      font-size: 0.75rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      opacity: 0.75;
    }
  }

  a.stat:hover {
    border-color: var(--accent);
    transform: translateY(-2px);
  }
</style>
