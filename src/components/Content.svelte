<script lang="ts">
  import type { ContentBlock } from '$/lib/blocks'
  import type { Component } from 'svelte'
  import Cta from './Embeds/Cta.svelte'
  import Feature from './Embeds/Feature.svelte'
  import Languages from './Embeds/Languages.svelte'
  import Skills from './Embeds/Skills.svelte'
  import Stats from './Embeds/Stats.svelte'
  import Spinner from './Spinner.svelte'

  interface Props {
    blocks: ContentBlock[]
    /** The page kit's own components, keyed by directive name */
    kitBlocks?: Record<string, Component<any>>
  }

  const { blocks, kitBlocks = {} }: Props = $props()

  // Has to agree with BLOCK_COMPONENTS in $/lib/blocks.ts, which is what the
  // loader checks a directive against. A name here without one there never
  // reaches this component.
  const registry: Record<string, Component<any>> = {
    cta: Cta,
    feature: Feature,
    stats: Stats,
    languages: Languages,
    skills: Skills,
    spinner: Spinner,
  }
</script>

<!-- Server rendered like the rest of the page. Mounting components after
     hydration leaves empty boxes in the prerendered HTML and a flash on load. -->
<div class="content-blocks">
  {#each blocks as block, index (block.kind === 'component' ? block.id : `html-${index}`)}
    {#if block.kind === 'html'}
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
      {@html block.html}
    {:else}
      {@const Block = registry[block.name] ?? kitBlocks[block.name]}
      {#if Block}
        <Block {...block.props} />
      {/if}
    {/if}
  {/each}
</div>
