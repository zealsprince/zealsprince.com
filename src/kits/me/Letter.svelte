<script lang="ts">
  import Cta from '$/components/Embeds/Cta.svelte'
  import { reveal } from '$/lib/client/reveal'

  interface Note {
    /** Paragraph the note sits beside, counting from 1 */
    at: number
    text: string
    href?: string
  }

  interface Props {
    notes?: Note[]
    /** A button under the last paragraph, in line with the text */
    cta?: { label: string, href: string }
    /** Body markdown, rendered by the loader */
    html?: string
  }

  const { notes = [], cta, html = '' }: Props = $props()

  // Split on the server so every paragraph gets its own row, and a note can
  // sit level with the paragraph it belongs to
  const paragraphs = $derived(html.match(/<p>[\s\S]*?<\/p>/g) ?? [])

  function noteFor(index: number) {
    return notes.find(note => note.at === index + 1)
  }
</script>

<section class="letter" data-width="wide" use:reveal>
  {#each paragraphs as paragraph, i (i)}
    {@const note = noteFor(i)}
    <div class="row" class:first={i === 0}>
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
      <div class="text">{@html paragraph}</div>

      {#if note}
        <aside class="note">
          {#if note.href}
            <a href={note.href}>{note.text} <span aria-hidden="true">&#8594;</span></a>
          {:else}
            {note.text}
          {/if}
        </aside>
      {/if}
    </div>
  {/each}

  {#if cta}
    <div class="row">
      <div class="text sign-off">
        <Cta actions={[cta]} />
      </div>
    </div>
  {/if}
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .letter {
    display: grid;
    gap: var(--space-2xs);
    margin-block: var(--space-md) var(--space-2xl);
  }

  // Text in the reading measure, notes hanging in the right margin
  .row {
    display: grid;
    grid-template-columns: minmax(0, 0.4fr) minmax(0, var(--measure)) minmax(11rem, 1fr);
    column-gap: var(--space-lg);
    align-items: start;
  }

  .text {
    grid-column: 2;

    :global(p) {
      margin: 0 0 var(--space-sm);
    }
  }

  .sign-off :global(.cta) {
    margin-block: var(--space-xs) 0;
  }

  // The opening paragraph is set big
  .first .text :global(p) {
    font-size: clamp(1.3rem, 2.2vw, 1.65rem);
    line-height: 1.45;
    text-align: start;
    hyphens: manual;
    color: var(--color-primary);
  }

  .note {
    grid-column: 3;
    max-width: 16rem;
    padding-top: 0.2rem;
    padding-left: var(--space-sm);
    border-left: 1px solid var(--color-link);
    font-size: 0.95rem;
    line-height: 1.4;
    color: var(--me-pencil);

    a {
      color: var(--color-link);
      text-decoration: none;

      &:focus-visible {
        outline: 2px solid var(--color-link);
        outline-offset: 3px;
      }
    }
  }

  // No margin to hang notes in, so they drop under their paragraph
  @media (max-width: vars.$breakpoint-lg) {
    .row {
      grid-template-columns: minmax(0, 1fr);
    }

    .text,
    .note {
      grid-column: 1;
    }

    .note {
      margin: 0 0 var(--space-md) var(--space-md);
    }
  }
</style>
