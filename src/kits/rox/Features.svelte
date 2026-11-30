<script lang="ts">
  import type { Component } from 'svelte'
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { reveal } from '$/lib/client/reveal'
  import { rove } from '$/lib/client/roving'
  import {
    AudioWaveform,
    ChevronDown,
    ChevronRight,
    Disc3,
    History,
    Languages,
    LayoutPanelLeft,
    Library,
    ListMusic,
    MicVocal,
    MonitorCog,
    Palette,
    Play,
    Radio,
    Search,
    Share2,
    SlidersHorizontal,
    Sparkles,
    Tags,
    Terminal,
    Tv,
  } from '@lucide/svelte'

  interface Area {
    name: string
    /** The short segment this area sits under */
    group: string
    /** What the area is for, a few sentences */
    text?: string
    items: string[]
  }

  interface Props {
    areas: Area[]
  }

  const { areas }: Props = $props()

  // Keyed by the area names in content/rox.md. An area added there without an
  // entry here gets the disc.
  const ICONS: Record<string, Component<any>> = {
    Library,
    Playback: Play,
    Sound: AudioWaveform,
    Audio: SlidersHorizontal,
    Panels: LayoutPanelLeft,
    Theming: Palette,
    Shaders: Sparkles,
    MilkDrop: Tv,
    Tagging: Tags,
    Lyrics: MicVocal,
    History,
    Playlists: ListMusic,
    Sources: Radio,
    Sharing: Share2,
    Language: Languages,
    Control: Terminal,
    System: MonitorCog,
  }

  // Groups in the order their first area appears
  const groups = $derived([...new Set(areas.map(a => a.group))])

  // Past this an area shows a Show all toggle, so one long area can't set the
  // height of the whole block
  const PREVIEW = 9

  let groupIndex = $state(0)
  let query = $state('')
  let showAll = $state(false)
  let root: HTMLElement | undefined = $state()

  // One area open at a time, the first of the group to begin with
  // svelte-ignore state_referenced_locally
  let opened = $state(areas[0]?.name ?? '')

  const group = $derived(groups[groupIndex])
  const shown = $derived(areas.filter(a => a.group === group))

  const total = $derived(areas.reduce((sum, a) => sum + a.items.length, 0))
  const needle = $derived(query.trim().toLowerCase())

  // A search looks through every area and keeps them grouped
  const results = $derived(needle
    ? areas
        .map(a => ({ name: a.name, group: a.group, items: a.items.filter(item => `${a.name} ${item}`.toLowerCase().includes(needle)) }))
        .filter(r => r.items.length > 0)
    : [])

  const found = $derived(results.reduce((sum, r) => sum + r.items.length, 0))

  function iconOf(name: string) {
    return ICONS[name] ?? Disc3
  }

  // The lead's first sentence, for the one-line summary on a row
  function firstSentence(text = '') {
    return text.split(/(?<=[.!?])\s/)[0]
  }

  // Splits an item around the search term so the match can be marked
  function parts(text: string): [string, string, string] {
    const at = needle ? text.toLowerCase().indexOf(needle) : -1
    if (at === -1)
      return [text, '', '']

    return [text.slice(0, at), text.slice(at, at + needle.length), text.slice(at + needle.length)]
  }

  function pickGroup(index: number) {
    groupIndex = index
    query = ''
    open(shown[0]?.name ?? '')
  }

  function stepGroups(event: KeyboardEvent) {
    rove(event, { index: groupIndex, count: groups.length, select: pickGroup })
  }

  function open(name: string) {
    opened = name
    showAll = false
  }

  // A search result opens its group with that area showing
  function openArea(name: string) {
    const target = areas.find(a => a.name === name)
    if (!target)
      return

    groupIndex = groups.indexOf(target.group)
    query = ''
    open(name)

    queueMicrotask(() => {
      const row = root?.querySelector<HTMLElement>(`[data-area="${CSS.escape(name)}"]`)
      row?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    })
  }
</script>

<section class="features" data-width="wide" use:reveal bind:this={root}>
  <div class="search">
    <Search size={15} aria-hidden="true" />
    <label class="sr-only" for="feature-search">Search every feature</label>
    <input id="feature-search" type="search" placeholder="Search features" autocomplete="off" bind:value={query} />
    <p class="count" aria-live="polite">{needle ? `${found} of ${total} match` : `${total} features`}</p>
  </div>

  <div class="groups" role="tablist" aria-label="Feature groups" tabindex="-1" onkeydown={stepGroups} style:--count={groups.length}>
    {#each groups as name, index (name)}
      <button
        type="button"
        role="tab"
        id="feature-group-{index}"
        aria-selected={!needle && index === groupIndex}
        aria-controls="feature-panel"
        tabindex={index === groupIndex ? 0 : -1}
        onclick={() => pickGroup(index)}
      >{name}</button>
    {/each}
  </div>

  <div class="panel" id="feature-panel" role="tabpanel" aria-labelledby="feature-group-{groupIndex}">
    {#if needle}
      {#each results as result (result.name)}
        {@const Icon = iconOf(result.name)}
        <section class="result">
          <button type="button" class="result-head" onclick={() => openArea(result.name)}>
            <Icon size={16} aria-hidden="true" />
            <span class="result-name">{result.name}</span>
            <span class="result-group">in {result.group}</span>
            <ChevronRight size={14} aria-hidden="true" />
          </button>

          <ul class="items">
            {#each result.items as item (item)}
              {@const [before, match, after] = parts(item)}
              <li>{before}{#if match}<mark>{match}</mark>{/if}{after}</li>
            {/each}
          </ul>
        </section>
      {:else}
        <p class="empty">Nothing matches "{query}". It might still be in there under another name.</p>
      {/each}
    {:else}
      <!-- One grid: on a wide screen the rows take the left column and the
           open area spans the right; on a phone it falls in under its row -->
      <div class="browser" style:--rows={shown.length}>
        {#each shown as area, index (area.name)}
          {@const Icon = iconOf(area.name)}
          {@const isOpen = opened === area.name}
          <button
            type="button"
            class="row"
            class:open={isOpen}
            data-area={area.name}
            aria-expanded={isOpen}
            aria-controls="feature-area"
            style:order={index * 2}
            onclick={() => open(area.name)}
          >
            <Icon size={16} aria-hidden="true" />
            <span class="row-text">
              <span class="row-name">{area.name}</span>
              {#if area.text}
                <span class="row-summary">{firstSentence(area.text)}</span>
              {/if}
            </span>
            <span class="chevron" aria-hidden="true"><ChevronDown size={14} /></span>
          </button>

          {#if isOpen}
            <div class="detail" id="feature-area" style:order={index * 2 + 1}>
              <h3>{area.name}</h3>

              {#if area.text}
                <p class="lead">{area.text}</p>
              {/if}

              <ul class="items">
                {#each showAll ? area.items : area.items.slice(0, PREVIEW) as item (item)}
                  <li>{item}</li>
                {/each}
              </ul>

              {#if area.items.length > PREVIEW}
                <button type="button" class="more" aria-expanded={showAll} onclick={() => (showAll = !showAll)}>
                  {showAll ? 'Show fewer' : `Show all ${area.items.length}`}
                </button>
              {/if}
            </div>
          {/if}
        {/each}
      </div>
    {/if}
  </div>
</section>

<style lang="scss">
  .features {
    margin-block: var(--space-md) var(--space-xl);
    border: 1px solid var(--rx-border);
    background: var(--rx-panel);
    font-size: 0.875rem;
  }

  // Field and count share one row, and the count drops under it on a phone
  .search {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.5rem;
    padding: 0.35rem 0.75rem;
    background: var(--rx-header);
    border-bottom: 1px solid var(--rx-border);
    color: var(--rx-dim);

    input {
      flex: 1 1 10rem;
      min-width: 0;
      padding: 0.3rem 0;
      border: 0;
      border-bottom: 1px solid transparent;
      border-radius: 0;
      background: none;
      color: var(--rx-bright);
      font: inherit;

      &::placeholder {
        color: var(--rx-muted);
      }

      &:focus-visible {
        outline: none;
        border-bottom-color: var(--rx-accent);
      }
    }
  }

  .count {
    margin: 0 0 0 auto;
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  // Equal segments in one row at every width, nothing scrolls sideways
  .groups {
    display: grid;
    grid-template-columns: repeat(var(--count), minmax(0, 1fr));
    border-bottom: 1px solid var(--rx-border);
    background: var(--rx-header);
    outline: none;

    button {
      min-width: 0;
      padding: 0.45rem 0.25rem;
      border: 0;
      border-bottom: 2px solid transparent;
      margin-bottom: -1px;
      background: none;
      color: var(--rx-dim);
      font: inherit;
      font-size: 0.8rem;
      font-weight: 600;
      overflow-wrap: anywhere;
      cursor: pointer;
      transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease;

      & + button {
        border-left: 1px solid var(--rx-border);
      }

      &:hover {
        background: var(--rx-control);
        color: var(--rx-bright);
      }

      &[aria-selected='true'] {
        border-bottom-color: var(--rx-accent);
        background: var(--rx-panel);
        color: var(--rx-bright);
      }

      &:focus-visible {
        outline: 2px solid var(--rx-accent);
        outline-offset: -2px;
      }
    }
  }

  .panel {
    padding: 0.75rem;
  }

  // The rows sit in their own auto tracks and a last flexible track takes
  // whatever height the open area has beyond them, so the rows never stretch
  .browser {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
    grid-template-rows: repeat(var(--rows), auto) 1fr;
    column-gap: 1rem;
  }

  .row {
    grid-column: 1;
    display: flex;
    align-items: center;
    gap: 0.55rem;
    min-width: 0;
    padding: 0.4rem 0.55rem;
    border: 0;
    border-left: 2px solid transparent;
    background: none;
    color: var(--rx-text);
    font: inherit;
    text-align: left;
    cursor: pointer;

    :global(svg) {
      flex: none;
      color: var(--rx-dim);
    }

    &:hover {
      background: var(--rx-control);
    }

    &.open {
      border-left-color: var(--rx-accent);
      background: color-mix(in srgb, var(--rx-accent) 14%, transparent);

      :global(svg) {
        color: var(--rx-accent);
      }
    }

    &:focus-visible {
      outline: 2px solid var(--rx-accent);
      outline-offset: -2px;
    }
  }

  // Name and summary on one line, the summary cut to fit with an ellipsis.
  // The whole sentence is the detail's lead, so nothing is lost.
  .row-text {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    flex: 1;
    min-width: 0;
  }

  .row-name {
    flex: none;
    color: var(--rx-bright);
    font-weight: 600;
  }

  .row-summary {
    min-width: 0;
    overflow: hidden;
    color: var(--rx-dim);
    font-size: 0.75rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chevron {
    display: none;
  }

  .detail {
    grid-column: 2;
    grid-row: 1 / -1;
    min-width: 0;
    padding: 0.15rem 0 0;
  }

  h3 {
    margin: 0;
    color: var(--rx-bright);
    font-size: 1.15rem;
    font-weight: 700;
    letter-spacing: -0.01em;

    &::after {
      display: none;
    }
  }

  .lead {
    max-width: 48rem;
    margin: 0.3rem 0 0;
    color: var(--rx-text);
    font-size: 0.875rem;
    line-height: 1.5;
    text-align: start;
  }

  // Dense columns, no rule per row: a small accent tick marks each entry
  .items {
    columns: 3 12rem;
    column-gap: 1.25rem;
    margin: 0.6rem 0 0;
    padding: 0;
    list-style: none;

    li {
      position: relative;
      break-inside: avoid;
      margin: 0;
      padding: 0.12rem 0 0.12rem 0.7rem;
      color: var(--rx-text);
      font-size: 0.8rem;
      line-height: 1.4;

      &::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0.72em;
        width: 0.3rem;
        height: 1px;
        background: var(--rx-accent);
      }
    }
  }

  .more {
    margin-top: 0.4rem;
    padding: 0;
    border: 0;
    background: none;
    color: var(--rx-accent);
    font: inherit;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;

    &:hover {
      text-decoration: underline;
    }

    &:focus-visible {
      outline: 2px solid var(--rx-accent);
      outline-offset: 2px;
    }
  }

  .result + .result {
    margin-top: 0.75rem;
  }

  .result-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.2rem 0.5rem;
    padding: 0;
    border: 0;
    background: none;
    color: var(--rx-bright);
    font: inherit;
    text-align: left;
    cursor: pointer;

    :global(svg) {
      color: var(--rx-accent);
    }

    &:hover .result-name {
      color: var(--rx-accent);
    }

    &:focus-visible {
      outline: 2px solid var(--rx-accent);
      outline-offset: 2px;
    }
  }

  .result-name {
    font-weight: 700;
  }

  .result-group {
    color: var(--rx-dim);
    font-size: 0.75rem;
  }

  .result .items {
    margin-top: 0.3rem;
  }

  mark {
    background: var(--rx-accent);
    color: var(--rx-on-accent);
  }

  .empty {
    margin: 0;
    color: var(--rx-dim);
  }

  @media (max-width: 1000px) {
    .browser {
      grid-template-columns: 14rem minmax(0, 1fr);
    }

    .items {
      columns: 2 10rem;
    }
  }

  // On a phone the open area falls in under its own row
  @media (max-width: 599px) {
    .panel {
      padding: 0.5rem;
    }

    .browser {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: none;
    }

    .row {
      padding: 0.5rem;
    }

    .chevron {
      display: grid;
      color: var(--rx-dim);
      transition: rotate 0.2s ease;

      .open & {
        rotate: 180deg;
        color: var(--rx-accent);
      }
    }

    .detail {
      grid-column: 1;
      grid-row: auto;
      padding: 0.3rem 0.5rem 0.75rem;
    }

    .detail h3 {
      display: none;
    }

    .items {
      columns: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .groups button,
    .chevron {
      transition: none;
    }
  }
</style>
