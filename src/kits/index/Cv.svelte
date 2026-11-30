<script lang="ts">
  import { FileUser } from '@lucide/svelte'

  interface Document {
    label: string
    href: string
  }

  interface Props {
    /** CV downloads, one per language */
    items?: Document[]
  }

  const { items = [] }: Props = $props()
</script>

<!-- The same two files the contact block offers at the bottom, up here where
     someone reading the history is most likely to want them. -->
<p class="cv" data-width="wide">
  <span class="label"><FileUser size={16} aria-hidden="true" /> CV</span>

  {#each items as document (document.href)}
    <a href={document.href} target="_blank" rel="noopener">{document.label}</a>
  {/each}
</p>

<style lang="scss">
  .cv {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-xs);
    // Tucked up under the heading it belongs to
    margin: calc(-1 * var(--space-sm)) 0 var(--space-lg);
  }

  .label {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2xs);
    margin-right: var(--space-2xs);
    font-size: 0.8rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--color-text);
    opacity: 0.7;
  }

  a {
    padding: 0.4rem 0.9rem;
    border: 1px solid var(--color-secondary);
    border-radius: 999px;
    color: var(--color-text);
    font-size: 0.8rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    transition:
      border-color 0.2s ease,
      color 0.2s ease;

    &:hover,
    &:focus-visible {
      border-color: var(--color-link);
      color: var(--color-link) !important;
    }
  }
</style>
