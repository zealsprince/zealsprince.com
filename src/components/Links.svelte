<script lang="ts">
  import type { RawLink } from '$types/Content'

  import type { Component } from 'svelte'
  import { editorAvailable } from '$/lib/client/editor'

  import {
    Si500px,
    SiArtstation,
    SiDeviantart,
    SiGithub,
    SiInstagram,
    SiSteam,
    SiX,
  } from '@icons-pack/svelte-simple-icons'
  import {
    Box,
    FileUser,
    Globe,
    Mail,
    Rss,
  } from '@lucide/svelte'
  import LinkedIn from './icons/LinkedIn.svelte'

  interface Props {
    links?: RawLink[]
    /** Lay out in flow instead of floating over the hero. */
    inline?: boolean
    /** Write each link's name next to its icon */
    labelled?: boolean
  }

  const { links = [], inline = false, labelled = false }: Props = $props()

  interface ProcessedLink {
    href: string
    label: string
    iconComponent: any | null
  }

  // Map icon names to actual Svelte components
  const iconMap: Record<string, Component | any> = {
    'default': Globe,
    '500px': Si500px,
    'artstation': SiArtstation,
    'blog': Rss,
    'box': Box,
    'cv': FileUser,
    'deviantart': SiDeviantart,
    'email': Mail,
    'github': SiGithub,
    'instagram': SiInstagram,
    'linkedin': LinkedIn,
    'steam': SiSteam,
    'twitter': SiX,
    'x': SiX,
  }

  const processedLinks: ProcessedLink[] = $derived.by(() => {
    if (!links)
      return []

    const result = links
      .map((link) => {
        let iconComponent = iconMap[link.icon ? link.icon.toLowerCase() : 'default']
        if (!iconComponent)
          iconComponent = iconMap.default
        return {
          href: link.url,
          label: link.name,
          iconComponent: iconComponent || null,
        }
      })
      .filter(link => link.iconComponent !== null)

    // Add custom editor link in development mode
    if (import.meta.env.DEV && editorAvailable()) {
      const url = new URL(window.location.href)
      url.searchParams.set('editor', 'true')
      result.push({
        href: url.toString(),
        label: 'Editor',
        iconComponent: Box,
      })
    }

    return result
  })
</script>

{#if processedLinks.length > 0}
  <div class="social-links" class:inline class:labelled>
    {#each processedLinks as link (link.href)}
      <a
        href={link.href}
        target="_blank"
        rel="noopener"
        aria-label={labelled ? undefined : link.label}
      >
        {#if link.iconComponent}
          {@const IconComponent = link.iconComponent}
          <IconComponent size={16} title={link.label} aria-hidden={labelled ? 'true' : undefined} />
        {/if}

        {#if labelled}
          <span>{link.label}</span>
        {/if}
      </a>
    {/each}
  </div>
{/if}

<style lang="scss">
  /* Positioned by whatever places it, so the same component works centred under
     the hero and inline in a footer. */
  .social-links {
    display: flex;
    flex-direction: row;
    gap: 1.2rem;
    background: none;
    pointer-events: auto;
  }

  // Footer placement: in the flow, no backdrop discs needed over a solid page
  .social-links.inline {
    position: static;
    gap: var(--space-md);
    flex-direction: row;
    flex-wrap: wrap;

    a {
      background-color: transparent;
      backdrop-filter: none;
      width: auto;
      height: auto;
      opacity: 0.7;
    }

    a:hover {
      background-color: transparent;
      transform: none;
      opacity: 1;
    }
  }

  .social-links.labelled {
    gap: var(--space-xs) var(--space-md);

    a {
      gap: 0.45rem;
      border-radius: 0;
      font-size: 0.8rem;
    }
  }

  .social-links a {
    color: var(--color-primary);
    opacity: 0.8;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    text-decoration: none;
    background-color: var(--color-background);
    backdrop-filter: blur(16px);
    border-radius: 50%;
    width: 32px;
    height: 32px;
  }
  .social-links a:hover {
    opacity: 1;
    transform: scale(1.1);
    color: var(--color-link) !important;
    background-color: rgba(255, 255, 255, 0.25);
  }

  @media (max-width: 900px) {
    .social-links:not(.inline) {
      gap: 0.9rem;
    }
  }

  // A row of names doesn't fit a phone, so each labelled link becomes a
  // button with only its mark, big enough for a thumb. The name stays in the
  // page for a screen reader.
  @media (max-width: 600px) {
    .social-links.labelled {
      gap: var(--space-xs);

      a {
        width: 2.75rem;
        height: 2.75rem;
        border: 1px solid var(--color-secondary);
        border-radius: 50%;
        opacity: 1;
      }

      a :global(svg) {
        width: 18px;
        height: 18px;
      }

      span {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    }
  }
</style>
