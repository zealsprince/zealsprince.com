<script lang="ts">
  import { reveal } from '$/lib/client/reveal'

  interface Person {
    name: string
    /** What they carried */
    text: string
  }

  interface Props {
    people: Person[]
  }

  const { people }: Props = $props()
</script>

<ul class="team" data-width="wide" use:reveal>
  {#each people as person (person.name)}
    <li>
      <strong>{person.name}</strong>
      <span>{person.text}</span>
    </li>
  {/each}
</ul>

<style lang="scss">
  .team {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
    gap: var(--space-sm);
    margin: var(--space-md) 0 var(--space-xl);
    padding: 0;
    list-style: none;
  }

  li {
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
