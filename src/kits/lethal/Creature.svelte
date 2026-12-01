<script lang="ts">
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { reveal } from '$/lib/client/reveal'
  import { playWhenNear } from '$/lib/client/video'

  interface Field {
    label: string
    value: string
  }

  interface Observation {
    label: string
    text: string
  }

  interface Props {
    id?: string
    name: string
    image: string
    alt: string
    /** The terminal's bestiary clip of the creature, and its first frame */
    video?: string
    poster?: string
    summary?: string
    fields?: Field[]
    /** Numbered behaviour notes. Room for the detail the page does not have yet. */
    observations?: Observation[]
    assessment?: string
    addendum?: string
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
    summary,
    fields = [],
    observations = [],
    assessment,
    addendum,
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

<section {id} class="creature" data-width="wide" use:reveal>
  <div class="plate-col">
    <figure class="shot">
      <div class="plate">
        <img src={image} {alt} width="1024" height="1024" loading="lazy" decoding="async" />
      </div>
      <figcaption class="lc-label caption">Specimen photo.</figcaption>
    </figure>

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
  </div>

  <div class="file">
    <header class="head">
      <p class="lc-label">Creature file</p>
      <h2>{name}</h2>
      {#if summary}
        <p class="summary">{summary}</p>
      {/if}
    </header>

    {#if fields.length}
      <dl class="fields">
        {#each fields as field (field.label)}
          <div>
            <dt class="lc-label">{field.label}</dt>
            <dd>{field.value}</dd>
          </div>
        {/each}
      </dl>
    {/if}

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

    {#if addendum}
      <aside class="addendum">
        <span class="lc-stamp">Addendum</span>
        <p>{addendum}</p>
      </aside>
    {/if}

    {#if href}
      <a class="cta" {href}>&gt; {cta}</a>
    {/if}
  </div>
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .creature {
    scroll-margin-top: var(--chrome-height);
    display: grid;
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.4fr);
    gap: var(--space-lg);
    margin-block: 0 var(--space-2xl);
    align-items: start;
  }

  // ── Specimen plate ──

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
    padding: var(--space-md) var(--space-lg) var(--space-lg);
    border: 1px solid var(--lc-line);
    background: var(--lc-panel);
  }

  .head {
    padding-bottom: var(--space-sm);
    border-bottom: 2px solid var(--color-primary);

    p {
      margin: 0;
    }
  }

  .head h2 {
    margin: 0.2rem 0 0.4rem;
    font-size: 4rem;
    color: var(--color-link);
    text-shadow: var(--lc-glow);
  }

  .summary {
    color: var(--color-primary);
  }

  .fields {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
    margin: 0;
    border-bottom: 1px solid var(--lc-line);

    div {
      display: grid;
      gap: 0.15rem;
      padding: 0.6rem 0.75rem 0.6rem 0;
      border-bottom: 1px dashed var(--lc-line);
    }

    dd {
      margin: 0;
      color: var(--color-primary);
    }
  }

  .report,
  .assessment {
    margin-top: var(--space-md);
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
    font-size: 1.05rem;
  }

  .addendum {
    display: grid;
    gap: var(--space-xs);
    justify-items: start;
    margin-top: var(--space-md);

    p {
      margin: 0;
    }

    .lc-stamp {
      font-size: 1.15rem;
    }
  }

  .cta {
    display: inline-block;
    margin-top: var(--space-md);
    font-family: var(--lc-display);
    font-size: 1.5rem;
    text-transform: uppercase;
    color: var(--color-link);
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
      padding: var(--space-sm) var(--space-md) var(--space-md);
    }

    .head h2 {
      font-size: 3rem;
    }
  }
</style>
