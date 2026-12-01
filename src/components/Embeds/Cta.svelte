<script lang="ts">
  import { accentStyle, resolveAccent } from '$/lib/accents'
  import { reveal } from '$/lib/client/reveal'
  import { ArrowRight, ArrowUpRight, Download } from '@lucide/svelte'

  interface Action {
    label: string
    href: string
    /** Overrides the arrow the link would get from where it points */
    icon?: 'download'
  }

  interface Props {
    /** The first is the button, the rest are quieter links beside it */
    actions?: Action[]
    /** A line of small print next to the buttons */
    note?: string
    /** Key into the accent map, or a colour. Falls back to the page link colour. */
    accent?: string
  }

  const { actions = [], note, accent }: Props = $props()

  const style = $derived(accentStyle(resolveAccent(accent)))

  const links = $derived(actions.map((action) => {
    const external = /^https?:\/\//.test(action.href)

    return {
      ...action,
      external,
      Icon: action.icon === 'download' ? Download : external ? ArrowUpRight : ArrowRight,
    }
  }))
</script>

{#if links.length}
  <div class="cta" {style} use:reveal>
    {#each links as link, index (link.href)}
      <a
        class="action"
        class:primary={index === 0}
        href={link.href}
        target={link.external ? '_blank' : undefined}
        rel={link.external ? 'noopener' : undefined}
      >
        {link.label}
        <link.Icon size={16} aria-hidden="true" />
      </a>
    {/each}

    {#if note}
      <p class="note">{note}</p>
    {/if}
  </div>
{/if}

<style lang="scss">
  .cta {
    --accent: var(--accent-light, var(--color-link));

    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
    margin-block: var(--space-md) var(--space-lg);
  }

  :global(:root.dark) .cta {
    --accent: var(--accent-dark, var(--color-link));
  }

  // Named from the container down, so a kit's rules for links in its prose
  // don't reach the buttons
  .cta .action {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.65rem 1.15rem;
    border: 1px solid color-mix(in srgb, var(--accent) 50%, transparent);
    border-radius: var(--border-radius);
    font-size: 0.95rem;
    font-weight: 600;
    line-height: 1.2;
    color: var(--accent);
    text-decoration: none;
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease,
      color 0.2s ease,
      translate 0.2s ease;

    // The shell recolours every hovered link, and says so with !important
    &:hover {
      border-color: var(--accent);
      background-color: color-mix(in srgb, var(--accent) 14%, transparent);
      color: var(--accent) !important;
      translate: 0 -1px;
    }

    &:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 3px;
    }
  }

  .cta .action.primary {
    border-color: var(--accent);
    background-color: var(--accent);
    color: var(--cta-ink, var(--color-background));

    &:hover {
      background-color: color-mix(in srgb, var(--accent) 86%, var(--color-primary));
      color: var(--cta-ink, var(--color-background)) !important;
    }
  }

  .cta .note {
    margin: 0;
    font-size: 0.85rem;
    opacity: 0.7;
  }

  @media (prefers-reduced-motion: reduce) {
    .cta .action:hover {
      translate: none;
    }
  }
</style>
