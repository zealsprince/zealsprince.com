<script lang="ts">
  import LinkedIn from '$/components/icons/LinkedIn.svelte'
  import { reveal } from '$/lib/client/reveal'
  import { Globe } from '@lucide/svelte'

  interface Person {
    name: string
    /** What they carried */
    text: string
    /** Their LinkedIn profile, which puts the mark in the card's corner */
    linkedin?: string
    /** Their own site, beside it */
    site?: string
  }

  interface Props {
    people: Person[]
  }

  const { people }: Props = $props()
</script>

<ul class="team tn-field" data-width="wide" use:reveal>
  {#each people as person (person.name)}
    <li>
      <strong>{person.name}</strong>
      <span>{person.text}</span>

      {#if person.site || person.linkedin}
        <span class="links">
          {#if person.site}
            <a href={person.site} target="_blank" rel="noopener" aria-label="{person.name}'s site">
              <Globe size={16} aria-hidden="true" />
            </a>
          {/if}

          {#if person.linkedin}
            <a href={person.linkedin} target="_blank" rel="noopener" aria-label="{person.name} on LinkedIn">
              <LinkedIn size={16} title="" aria-hidden="true" />
            </a>
          {/if}
        </span>
      {/if}
    </li>
  {/each}
</ul>

<style lang="scss">
  .team {
    --tn-near: var(--tn-violet);
    --tn-far: var(--tn-cyan);

    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
    gap: var(--space-sm);
    margin: var(--space-md) 0 var(--space-xl);
    padding: 0;
    list-style: none;
  }

  li {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--space-3xs);
    margin: 0;
    padding: var(--space-sm);
    border: 1px solid var(--tn-line);
    border-radius: var(--border-radius);
    background: var(--tn-panel);
    text-align: left;
  }

  // Room beside the name for as many marks as the card has
  li:has(.links) strong {
    padding-right: 2rem;
  }

  li:has(.links a + a) strong {
    padding-right: 4rem;
  }

  // Each link is padded out from its mark so there is something to press
  .links {
    position: absolute;
    top: calc(var(--space-sm) - 0.5rem);
    right: calc(var(--space-sm) - 0.5rem);
    display: flex;

    a {
      display: grid;
      place-items: center;
      width: 2rem;
      height: 2rem;
      border-radius: var(--border-radius);
      color: var(--tn-dim);
      transition: color 0.2s ease;

      &:hover {
        color: var(--tn-blue-ink);
      }

      &:focus-visible {
        outline: 2px solid var(--color-link);
        outline-offset: 2px;
      }
    }
  }

  strong {
    font-size: 1.05rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--color-primary);
  }

  span {
    font-size: 0.875rem;
    line-height: 1.45;
  }
</style>
