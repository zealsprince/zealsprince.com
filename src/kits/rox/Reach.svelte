<script lang="ts">
  import { reveal } from '$/lib/client/reveal'

  interface Way {
    name: string
    /** A short qualifier next to the name */
    tag?: string
    text: string
    /** The wire it speaks, shown as literal text */
    wire?: string
    href?: string
    cta?: string
  }

  interface Props {
    ways: Way[]
  }

  const { ways }: Props = $props()
</script>

<ul class="reach rx-field" data-width="wide" use:reveal>
  {#each ways as way (way.name)}
    <li>
      <h3>
        {way.name}
        {#if way.tag}
          <span class="tag">{way.tag}</span>
        {/if}
      </h3>

      <p>{way.text}</p>

      {#if way.wire}
        <code>{way.wire}</code>
      {/if}

      {#if way.href}
        <a href={way.href} target="_blank" rel="noopener">{way.cta ?? 'Read the guide'}</a>
      {/if}
    </li>
  {/each}
</ul>

<style lang="scss">
  .reach {
    list-style: none;
    margin: var(--space-md) 0 var(--space-xl);
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
    gap: 1px;
    // The gaps are the rules between cells
    background: var(--rx-border);
    border: 1px solid var(--rx-border);
  }

  li {
    display: flex;
    flex-direction: column;
    gap: var(--space-xs);
    margin: 0;
    padding: var(--space-md);
    background: var(--rx-panel);
    text-align: left;
  }

  h3 {
    display: flex;
    align-items: baseline;
    gap: var(--space-2xs);
    margin: 0;
    font-size: 1.05rem;
    font-weight: 600;
    color: var(--rx-bright);
  }

  .tag {
    padding: 0.1em 0.5em;
    border: 1px solid var(--rx-accent);
    font-size: 0.68rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--rx-accent);
  }

  // Four narrow columns, so the page's justified setting would open rivers
  p {
    margin: 0;
    font-size: 0.92rem;
    line-height: 1.6;
    text-align: left;
    hyphens: manual;
    color: var(--rx-text);
  }

  code {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    color: var(--rx-dim);
  }

  a {
    margin-top: auto;
    padding-top: var(--space-2xs);
    width: fit-content;
    font-size: 0.85rem;
    color: var(--rx-accent);
  }
</style>
