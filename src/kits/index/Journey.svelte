<script lang="ts">
  import { resolveAccent } from '$/lib/accents'
  import { reveal } from '$/lib/client/reveal'

  interface Entry {
    /** A job is a card, a project is a footnote between cards */
    kind?: 'role' | 'mark'
    /** "2020 - 2023", "2025 - now" or a lone start year */
    years: string
    title: string
    role?: string
    href?: string
    /** Paragraphs, for a job */
    text?: string[]
    /** A few words, for a project */
    note?: string
    /** Key into the accents map, for a project */
    accent?: string
  }

  interface Props {
    /** Newest first. They are shown in the order written. */
    entries?: Entry[]
  }

  const { entries = [] }: Props = $props()

  interface Mark {
    entry: Entry
    colours: ReturnType<typeof resolveAccent>
  }

  interface Column {
    year: number
    /** The job this column is about. None on a column that only holds projects. */
    entry?: Entry
    external: boolean
    /** Projects that started while this job ran, or in this year */
    marks: Mark[]
  }

  // "2024 - 2025" covers both years, a lone year or "now" is still running
  function span(years: string) {
    const match = /(\d{4})(?:\s*-\s*(\d{4}|now))?/.exec(years)
    const from = match ? Number(match[1]) : 0
    const to = !match?.[2] || match[2] === 'now' ? Number.POSITIVE_INFINITY : Number(match[2])

    return { from, to }
  }

  // One column per job, and each project goes under the job that was running
  // the year it started. A project from before any job gets a column of its
  // own year, shared with the others from that year.
  const columns = $derived.by(() => {
    const jobs: Column[] = entries
      .filter(entry => entry.kind !== 'mark')
      .map(entry => ({
        year: span(entry.years).from,
        entry,
        external: !!entry.href && /^https?:\/\//.test(entry.href),
        marks: [],
      }))

    const loose: Record<number, Column> = {}

    for (const entry of entries.filter(item => item.kind === 'mark')) {
      const year = span(entry.years).from
      const mark = { entry, colours: resolveAccent(entry.accent) }

      const job = jobs.find((column) => {
        const { from, to } = span(column.entry!.years)

        return from <= year && year <= to
      })

      if (job) {
        job.marks.push(mark)
        continue
      }

      loose[year] ??= { year, external: false, marks: [] }
      loose[year].marks.push(mark)
    }

    // Newest first. A sort that keeps jobs in the order they were written
    // when two start in the same year.
    return [...jobs, ...Object.values(loose)].sort((a, b) => b.year - a.year)
  })

  let scroller: HTMLElement | undefined = $state()
  let dragging = $state(false)
  let moved = 0

  // A mouse has no sideways wheel, so it can take hold of the strip and
  // pull. Touch and trackpads scroll it natively.
  function grab(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || event.button !== 0)
      return

    dragging = true
    moved = 0
  }

  function pull(event: PointerEvent) {
    if (!dragging || !scroller)
      return

    scroller.scrollLeft -= event.movementX
    moved += Math.abs(event.movementX)
  }

  function release() {
    dragging = false
  }

  // A drag that ends on a link is not a click on it
  function swallow(event: MouseEvent) {
    if (moved > 6) {
      event.preventDefault()
      event.stopPropagation()
    }
  }
</script>

<section class="journey" data-width="full" use:reveal>
  <p class="hint" aria-hidden="true">Drag back through the years &rarr;</p>

  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    bind:this={scroller}
    class="scroller"
    class:dragging
    role="region"
    aria-label="The journey so far, newest first"
    tabindex="0"
    onpointerdown={grab}
    onpointermove={pull}
    onpointerup={release}
    onpointerleave={release}
    onclickcapture={swallow}
  >
    <ol class="track">
      {#each columns as column (column.entry?.title ?? column.year)}
        {@const entry = column.entry}
        <li class="item" class:loose={!entry}>
          <!-- One line runs through every column, with a dot where each starts -->
          <p class="when">
            <span class="dot" aria-hidden="true"></span>
            <span class="year">{column.year}</span>
          </p>

          {#if entry}
            <p class="years">{entry.years}</p>
            <h3>
              {#if entry.href}
                <a href={entry.href} target={column.external ? '_blank' : undefined} rel={column.external ? 'noopener' : undefined}>{entry.title}</a>
              {:else}
                {entry.title}
              {/if}
            </h3>

            {#if entry.role}
              <p class="position">{entry.role}</p>
            {/if}

            {#each entry.text ?? [] as paragraph (paragraph)}
              <p class="copy">{paragraph}</p>
            {/each}
          {/if}

          <!-- What I started on the side in that stretch -->
          {#if column.marks.length}
            <ul class="alongside" class:only={!entry}>
              {#each column.marks as mark (mark.entry.title)}
                <li
                  style:--accent-light={mark.colours?.light}
                  style:--accent-dark={mark.colours?.dark}
                >
                  <span class="pip" aria-hidden="true"></span>
                  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
                  <a class="name" href={mark.entry.href}>{mark.entry.title}</a>

                  {#if mark.entry.note}
                    <span class="note">{mark.entry.note}</span>
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
        </li>
      {/each}
    </ol>
  </div>
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .journey {
    // The strip's inset, so its first item starts on the same edge as the
    // wide blocks above and below it
    --inset: max(var(--gutter), calc((100vw - var(--page-max)) / 2 + var(--gutter)));

    margin-bottom: var(--space-xl);
  }

  .hint {
    margin: 0 var(--inset) var(--space-xs);
    font-size: 0.75rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    text-align: right;
    opacity: 0.6;
  }

  .scroller {
    overflow-x: auto;
    overscroll-behavior-x: contain;
    padding: var(--space-xs) var(--inset) var(--space-md);
    cursor: grab;
    // The ends fade out, so the strip reads as continuing past the screen
    mask-image: linear-gradient(to right, transparent, #000 var(--inset), #000 calc(100% - var(--inset)), transparent);
    scrollbar-width: thin;
    scrollbar-color: var(--color-secondary) transparent;

    &.dragging {
      cursor: grabbing;
      user-select: none;
    }

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: -2px;
    }
  }

  .track {
    display: flex;
    align-items: stretch;
    width: max-content;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  // ── Items ──
  .item {
    --accent: var(--color-primary);

    flex: none;
    width: 26rem;
    margin: 0;
    padding-right: var(--space-lg);
  }

  // A column with no job in it, only the projects from that year
  .item.loose {
    width: auto;
    min-width: 14rem;
  }

  // The year sits on the line, and the line is each item's own top edge
  // meeting its neighbours'
  .when {
    display: flex;
    align-items: center;
    gap: var(--space-2xs);
    margin: 0 calc(-1 * var(--space-lg)) var(--space-sm) 0;
    padding-top: var(--space-sm);
    border-top: 1px solid var(--color-secondary);
  }

  .dot {
    flex: none;
    width: 0.6rem;
    height: 0.6rem;
    margin-top: calc(-1 * var(--space-sm) - 0.3rem - 0.5px);
    align-self: flex-start;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent);
  }

  .year {
    margin-left: -1.1rem;
    font-size: clamp(1.6rem, 3vw, 2.25rem);
    font-weight: var(--font-weight-light);
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
    color: var(--color-primary);
    opacity: 0.55;
  }

  // ── Projects ──
  // Footnotes to the job they ran beside, each in its own colour and case
  .alongside {
    display: flex;
    flex-direction: column;
    gap: var(--space-2xs);
    margin: var(--space-md) 0 0;
    padding: var(--space-sm) 0 0;
    border-top: 1px dashed color-mix(in srgb, var(--color-secondary) 80%, transparent);
    list-style: none;

    &.only {
      margin-top: 0;
      padding-top: 0;
      border-top: 0;
    }

    li {
      --accent: var(--accent-dark, var(--color-link));

      display: flex;
      align-items: baseline;
      gap: var(--space-2xs);
      margin: 0;
    }
  }

  :global(:root.light) .alongside li {
    --accent: var(--accent-light, var(--color-link));
  }

  .pip {
    flex: none;
    align-self: center;
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent);
  }

  .name {
    font-size: 1.05rem;
    white-space: nowrap;
    color: var(--accent);

    &:hover {
      color: var(--color-primary) !important;
    }
  }

  .note {
    font-size: 0.8rem;
    opacity: 0.7;
  }

  // ── Jobs ──
  .years {
    margin: 0;
    font-size: 0.8rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
    opacity: 0.75;
  }

  // Out of the .markdown heading treatment: no rule, and its own size
  h3 {
    display: block;
    margin: var(--space-3xs) 0;
    color: var(--color-primary);
    font-size: 1.6rem;
    line-height: 1.15;

    &::after {
      display: none;
    }
  }

  .position {
    margin: 0 0 var(--space-sm);
    color: var(--color-primary);
    text-align: start;
  }

  .copy {
    margin: 0 0 var(--space-sm);
    font-size: 0.95rem;
    line-height: 1.6;
    text-align: start;
    hyphens: manual;
  }

  @media (max-width: vars.$breakpoint-md) {
    .item {
      width: min(20rem, 78vw);
    }
  }
</style>
