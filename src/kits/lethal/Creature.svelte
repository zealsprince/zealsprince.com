<script lang="ts">
  import type { Field } from './Mod.svelte'
  import Cta from '$/components/Embeds/Cta.svelte'
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { playWhenNear } from '$/lib/client/video'
  import Mod from './Mod.svelte'

  interface Shot {
    image: string
    alt: string
    caption?: string
  }

  interface Observation {
    label: string
    text: string
  }

  interface Props {
    id?: string
    name: string
    /** The mod's icon, in the header */
    image?: string
    alt?: string
    /** The terminal's bestiary clip of the creature, and its first frame */
    video?: string
    poster?: string
    /** Photographs for the evidence column, beside the clip */
    shots?: Shot[]
    summary?: string
    fields?: Field[]
    /** Numbered behaviour notes. Room for the detail the page does not have yet. */
    observations?: Observation[]
    assessment?: string
    href?: string
    cta?: string
    /** The incident report, rendered by the loader */
    html?: string
  }

  const {
    id,
    name,
    image,
    alt,
    video,
    poster,
    shots = [],
    summary,
    fields = [],
    observations = [],
    assessment,
    href,
    cta = 'Read more',
    html,
  }: Props = $props()

  // The scan is a model turning on a loop. Someone who asked for less motion
  // gets the still and a play button instead.
  function scan(node: HTMLVideoElement) {
    if (prefersReducedMotion()) {
      node.controls = true
      return
    }

    return playWhenNear(node)
  }
</script>

<Mod {id} kicker="Creature file" {name} {image} {alt} {summary} {fields}>
  <div class="creature" class:bare={!video && !shots.length}>
    {#if video || shots.length}
      <div class="plate-col">
        {#if video}
          <figure class="shot">
            <div class="plate scan">
              <video
                src={video}
                {poster}
                width="720"
                height="480"
                muted
                loop
                playsinline
                preload="none"
                aria-label="{name}, turning as a wireframe in the terminal's bestiary"
                use:scan
              ></video>
            </div>
            <figcaption class="lc-label caption">Terminal bestiary scan.</figcaption>
          </figure>
        {/if}

        {#each shots as shot (shot.image)}
          <figure class="shot">
            <div class="plate">
              <img src={shot.image} alt={shot.alt} width="1024" height="1024" loading="lazy" decoding="async" />
            </div>
            {#if shot.caption}
              <figcaption class="lc-label caption">{shot.caption}</figcaption>
            {/if}
          </figure>
        {/each}
      </div>
    {/if}

    <div class="file">
      {#if html}
        <div class="report">
          <h3 class="lc-label">Incident report</h3>
          <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
          {@html html}
        </div>
      {/if}

      {#if observations.length}
        <div class="report">
          <h3 class="lc-label">Observed behaviour</h3>
          <ol class="observations">
            {#each observations as note (note.label)}
              <li><strong>{note.label}</strong> {note.text}</li>
            {/each}
          </ol>
        </div>
      {/if}

      {#if assessment}
        <div class="assessment">
          <h3 class="lc-label">Assessment</h3>
          <p>{assessment}</p>
        </div>
      {/if}

      {#if href}
        <Cta actions={[{ label: cta, href }]} />
      {/if}
    </div>
  </div>
</Mod>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .creature {
    display: grid;
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.4fr);
    gap: var(--space-lg);
    align-items: start;
  }

  // Nothing for the evidence column yet, so the file takes the reading width
  .creature.bare {
    grid-template-columns: minmax(0, 46rem);
  }

  // ── Evidence ──

  .plate-col {
    position: sticky;
    top: calc(var(--chrome-height) + var(--space-md));
    display: grid;
    gap: var(--space-md);
  }

  .shot {
    margin: 0;
  }

  .plate {
    aspect-ratio: 1;
    overflow: hidden;
    border: 1px solid var(--lc-line);
    background: #000;

    img,
    video {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  // The terminal's clip is 3:2
  .scan {
    aspect-ratio: 3 / 2;
  }

  .caption {
    display: block;
    margin: var(--space-xs) 0 0;
  }

  // ── File ──

  .file {
    padding: var(--space-sm) var(--space-md) var(--space-md);
    font-size: 0.92rem;
    border: 1px solid var(--lc-line);
    background: var(--lc-panel);
  }

  .report,
  .assessment {
    margin-top: var(--space-md);
  }

  .file > :first-child {
    margin-top: 0;
  }

  .file h3 {
    display: block;
    margin: 0 0 var(--space-2xs);
  }

  // Report paragraphs carry line numbers, like a typed statement
  .report {
    counter-reset: line;

    :global(p) {
      counter-increment: line;
      position: relative;
      padding-left: 2.6rem;
    }

    :global(p)::before {
      content: counter(line, decimal-leading-zero);
      position: absolute;
      left: 0;
      color: var(--lc-dim);
      font-size: 0.75rem;
      line-height: 2.2;
    }
  }

  .observations {
    padding-left: 2.6rem;
  }

  .assessment p {
    margin: 0;
    padding: var(--space-sm) var(--space-md);
    border-left: 4px solid var(--color-link);
    background: color-mix(in srgb, var(--color-link) 8%, transparent);
    color: var(--color-primary);
  }

  // The shared button, in the file's last line
  .file :global(.cta) {
    margin-bottom: 0;
  }

  :global(:root.light) .plate {
    border: 8px solid #fbf8f1;
    box-shadow: 0 0 0 1px rgb(42 34 25 / 0.25), 0 16px 30px -20px rgb(40 25 10 / 0.6);
    rotate: -1.5deg;
  }

  :global(:root.light) .scan {
    rotate: 1deg;
  }

  @media (max-width: vars.$breakpoint-lg) {
    .creature {
      grid-template-columns: minmax(0, 1fr);
    }

    .plate-col {
      position: static;
      max-width: 22rem;
    }
  }

  @media (max-width: vars.$breakpoint-md) {
    .file {
      padding: var(--space-sm) var(--space-sm) var(--space-md);
    }
  }
</style>
