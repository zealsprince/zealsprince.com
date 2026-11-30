<script lang="ts">
  import { reveal } from '$/lib/client/reveal'

  interface Cell {
    title: string
    text: string
    /** Path on hivecom.net, shown as the cell's address */
    path?: string
  }

  interface Props {
    items?: Cell[]
  }

  const { items = [] }: Props = $props()
</script>

<!-- Six areas of the site as a honeycomb. Every other column sits half a
     cell lower, which is all it takes for a grid to read as a comb. -->
<ul class="hc-cells" data-width="wide" use:reveal>
  {#each items as item (item.title)}
    <li>
      <svg class="hex" viewBox="0 0 24 24" aria-hidden="true">
        <polygon points="12,1.5 21.5,7 21.5,17 12,22.5 2.5,17 2.5,7" />
      </svg>
      <h3>{item.title}</h3>
      {#if item.path}
        <span class="path">{item.path}</span>
      {/if}
      <p>{item.text}</p>
    </li>
  {/each}
</ul>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .hc-cells {
    --rise: 3rem;

    margin: var(--space-lg) 0 calc(var(--space-xl) + var(--rise));
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-sm);
  }

  // Scoped through the list, so the shell's .markdown li and p rules lose
  .hc-cells li {
    position: relative;
    margin: 0;
    padding: var(--space-md);
    border: 1px solid var(--hc-line);
    background: var(--hc-panel);
    clip-path: polygon(1.2rem 0, 100% 0, 100% calc(100% - 1.2rem), calc(100% - 1.2rem) 100%, 0 100%, 0 1.2rem);
    transition:
      border-color 0.2s ease,
      background 0.2s ease;

    &:nth-child(3n + 2) {
      translate: 0 var(--rise);
    }

    &:hover {
      background: color-mix(in srgb, var(--color-link) 7%, var(--hc-panel));

      .hex polygon {
        fill: var(--color-link);
      }
    }
  }

  .hex {
    width: 1.6rem;
    height: 1.6rem;
    margin-bottom: var(--space-2xs);

    polygon {
      fill: none;
      stroke: var(--color-link);
      stroke-width: 1.5;
      transition: fill 0.2s ease;
    }
  }

  .hc-cells h3 {
    font-size: 1.15rem;
  }

  .path {
    display: block;
    margin-top: 0.15rem;
    font-family: var(--font-family);
    font-size: 0.75rem;
    color: var(--color-link);
  }

  .hc-cells p {
    margin: var(--space-xs) 0 0;
    font-size: 0.92rem;
    line-height: 1.55;
    text-align: start;
  }

  @media (max-width: vars.$breakpoint-lg) {
    .hc-cells {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .hc-cells li:nth-child(3n + 2) {
      translate: none;
    }

    .hc-cells li:nth-child(2n) {
      translate: 0 var(--rise);
    }
  }

  @media (max-width: vars.$breakpoint-md) {
    .hc-cells {
      grid-template-columns: minmax(0, 1fr);
      margin-bottom: var(--space-xl);
    }

    .hc-cells li:nth-child(2n) {
      translate: none;
    }
  }
</style>
