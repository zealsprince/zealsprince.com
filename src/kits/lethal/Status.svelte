<script lang="ts">
  import type { System } from './Board.svelte'
  import type { Field } from './Mod.svelte'
  import Cta from '$/components/Embeds/Cta.svelte'
  import Board from './Board.svelte'
  import Mod from './Mod.svelte'

  interface Props {
    id?: string
    name: string
    image?: string
    alt?: string
    summary?: string
    fields?: Field[]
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
    fields = [],
    systems = [],
    recovery,
    href,
    cta = 'Read more',
    html,
  }: Props = $props()
</script>

<Mod {id} kicker="Ship status board" {name} {image} {alt} {summary} {fields}>
  <div class="layout">
    <Board {systems} {recovery} />

    <div class="notes">
      {#if html}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
        {@html html}
      {/if}

      {#if href}
        <Cta actions={[{ label: cta, href }]} />
      {/if}
    </div>
  </div>
</Mod>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .layout {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
    gap: var(--space-lg);
    align-items: start;
  }

  // ── Notes ──

  .notes :global(p:first-child) {
    margin-top: 0;
  }

  .notes :global(.cta) {
    margin-bottom: 0;
  }

  @media (max-width: vars.$breakpoint-lg) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
