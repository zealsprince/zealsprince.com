<script lang="ts">
  import type { Skill, SkillLevel } from '$/lib/data/skills'
  import { tierColor } from '$/lib/data/proficiency'
  import { skillIcon } from '$/lib/data/skill-icons'
  import { SKILL_CATEGORY_ORDER, SKILL_LEVELS, SKILL_PLACE_ORDER, SKILLS } from '$/lib/data/skills'

  interface Props {
    skills?: Skill[]
    /**
     * The section's heading. It is drawn here and not in the markdown, so the
     * search can sit at the far end of its line.
     */
    title?: string
    /** The directive's body, rendered: the line or two under the heading */
    html?: string
  }

  const { skills = SKILLS, title, html }: Props = $props()

  // Strongest first. Only the levels something actually sits at get a column.
  const levels = $derived(
    (Object.keys(SKILL_LEVELS) as SkillLevel[])
      .filter(level => skills.some(skill => skill.level === level))
      .sort((a, b) => SKILL_LEVELS[b].tier - SKILL_LEVELS[a].tier),
  )

  // What is typed in the search box. It narrows the matrix to what matches,
  // by name, area or where it was used, so the list can keep growing.
  let query = $state('')

  const needle = $derived(query.trim().toLowerCase())

  function matches(skill: Skill): boolean {
    if (!needle)
      return true

    return [skill.name, skill.category, ...(skill.used ?? [])].some(text => text.toLowerCase().includes(needle))
  }

  const found = $derived(skills.filter(matches))

  const rows = $derived(
    SKILL_CATEGORY_ORDER
      .map(category => ({
        category,
        cells: levels.map(level => ({
          level,
          skills: found.filter(skill => skill.category === category && skill.level === level),
        })),
      }))
      .filter(row => row.cells.some(cell => cell.skills.length > 0)),
  )

  // Only the places something is actually tagged with
  const places = $derived(
    SKILL_PLACE_ORDER.filter(name => skills.some(skill => skill.used?.includes(name))),
  )

  let place: string | undefined = $state()

  // A level picked from the header row. Pointing at one lights its column,
  // clicking keeps it lit.
  let level: SkillLevel | undefined = $state()
  let levelHover: SkillLevel | undefined = $state()

  const lit = $derived(levelHover ?? level)

  // An area picked from the side works the same way on its row. With both
  // picked, only the cell where they cross stays lit.
  let area: string | undefined = $state()
  let areaHover: string | undefined = $state()

  const litArea = $derived(areaHover ?? area)

  function dimmed(skill: Skill): boolean {
    if (place !== undefined && !skill.used?.includes(place))
      return true

    if (litArea !== undefined && skill.category !== litArea)
      return true

    return lit !== undefined && skill.level !== lit
  }

  function toggleLevel(name: SkillLevel) {
    level = level === name ? undefined : name
  }

  function toggleArea(name: string) {
    area = area === name ? undefined : name
  }

  function togglePlace(name: string) {
    place = place === name ? undefined : name
  }
</script>

{#snippet icon(skill: Skill, size: number)}
  {@const Icon = skillIcon(skill.icon)}
  <Icon {size} />
{/snippet}

<div class="skills-container">
  <header class="head">
    {#if title}
      <h2>{title}</h2>
    {/if}

    <label class="search">
      <span class="search-label">Find</span>
      <input bind:value={query} type="search" placeholder="Skill, area or place" autocomplete="off" spellcheck="false" />
    </label>
  </header>

  {#if html}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
    {@html html}
  {/if}

  <!-- Where it was used. Picking one dims everything that was not. -->
  {#if places.length > 0}
    <div class="places" role="group" aria-label="Highlight by where it was used">
      <span class="places-label">Used on</span>

      {#each places as name (name)}
        <button type="button" class:on={place === name} aria-pressed={place === name} onclick={() => togglePlace(name)}>
          {name}
        </button>
      {/each}
    </div>
  {/if}

  <div class="matrix" style:--levels={levels.length}>
    <!-- The column headings are the legend, and controls: point at one to
         light everything under it, click to keep it lit -->
    <div class="matrix-head" role="group" aria-label="Highlight by level">
      <span></span>

      {#each levels as name (name)}
        {@const tier = SKILL_LEVELS[name].tier}
        <button
          type="button"
          class="level-head"
          class:on={lit === name}
          class:off={lit !== undefined && lit !== name}
          style:--tier-color={tierColor(tier)}
          aria-pressed={level === name}
          onclick={() => toggleLevel(name)}
          onpointerenter={() => (levelHover = name)}
          onpointerleave={() => (levelHover = undefined)}
          onfocus={() => (levelHover = name)}
          onblur={() => (levelHover = undefined)}
        >
          {SKILL_LEVELS[name].label}
        </button>
      {/each}
    </div>

    {#each rows as row (row.category)}
      <section class="matrix-row">
        <h3 class="category">
          <button
            type="button"
            class="area-head"
            class:on={litArea === row.category}
            class:off={litArea !== undefined && litArea !== row.category}
            aria-pressed={area === row.category}
            onclick={() => toggleArea(row.category)}
            onpointerenter={() => (areaHover = row.category)}
            onpointerleave={() => (areaHover = undefined)}
            onfocus={() => (areaHover = row.category)}
            onblur={() => (areaHover = undefined)}
          >
            {row.category}
          </button>
        </h3>

        {#each row.cells as cell (cell.level)}
          {@const level = SKILL_LEVELS[cell.level]}
          <ul class="cell" style:--tier-color={tierColor(level.tier)} aria-label="{row.category}, {level.label}">
            {#each cell.skills as skill (skill.name)}
              <li class="chip" class:dim={dimmed(skill)}>
                {@render icon(skill, 14)}
                <span>{skill.name}</span>
              </li>
            {/each}
          </ul>
        {/each}
      </section>
    {/each}
  </div>
</div>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .skills-container {
    margin: 0 0 var(--space-lg);
  }

  // ── Heading ──
  // The heading keeps the page's own style and rule. It takes the room the
  // search leaves, so the rule runs up to the search box and stops. The
  // space above and below belongs to the pair, not to the heading, or the
  // search would centre on the heading's margins instead of its text. A
  // page that spaces its headings differently sets it on `.head` too.
  .head {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-sm);
    margin: var(--space-xl) 0 var(--space-sm);
  }

  // Named from the container down, to outrank a page's own heading margins
  .skills-container .head h2 {
    flex: 1;
    margin: 0;
  }

  // ── Places ──
  .places {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2xs);
    margin-bottom: var(--space-sm);
  }

  .places-label {
    margin-right: var(--space-2xs);
    font-size: 0.7rem;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--color-text);
    opacity: 0.6;
  }

  .places button {
    padding: 0.3em 0.8em;
    border: 1px solid color-mix(in srgb, var(--color-secondary) 80%, transparent);
    border-radius: 999px;
    background: none;
    font: inherit;
    font-size: 0.8rem;
    color: var(--color-text);
    cursor: pointer;
    transition:
      color 0.15s ease,
      border-color 0.15s ease,
      background-color 0.15s ease;

    &:hover {
      border-color: var(--color-link);
      color: var(--color-link);
    }

    &.on {
      border-color: var(--color-link);
      background: var(--color-link);
      color: var(--color-background);
    }
  }

  // ── Search ──
  .search {
    display: flex;
    align-items: center;
    flex: 0 1 17rem;
    gap: var(--space-xs);
    padding: 0.4rem 0.8rem;
    border: 1px solid color-mix(in srgb, var(--color-secondary) 80%, transparent);
    border-radius: var(--border-radius);

    &:focus-within {
      border-color: var(--color-link);
    }

    input {
      flex: 1;
      min-width: 0;
      padding: 0;
      border: 0;
      background: none;
      font: inherit;
      font-size: 0.95rem;
      color: var(--color-primary);

      &::placeholder {
        color: var(--color-text);
        opacity: 0.5;
      }

      &:focus {
        outline: none;
      }
    }
  }

  .search-label {
    font-size: 0.7rem;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--color-text);
    opacity: 0.6;
  }

  // ── Matrix ──
  // Areas down the side, how at home I am across the top. The columns narrow
  // to the right because that is where the list thins out.
  .matrix {
    --columns: minmax(6.5rem, 9rem) 2.4fr 1.7fr 1.3fr 1fr;
  }

  .matrix-head,
  .matrix-row {
    display: grid;
    grid-template-columns: var(--columns);
    column-gap: var(--space-sm);
  }

  // No band behind it. A solid strip across a see-through page read as a
  // stray black bar.
  .matrix-head {
    padding: var(--space-sm) 0 var(--space-2xs);
  }

  // The label hangs under a bar in its own step of the ramp, so the heading
  // is also the legend, and a button
  .level-head {
    padding: var(--space-2xs) 0 var(--space-3xs);
    border: 0;
    border-top: 3px solid var(--tier-color);
    background: none;
    font: inherit;
    font-size: 0.7rem;
    letter-spacing: 0.14em;
    text-align: left;
    text-transform: uppercase;
    color: var(--tier-color);
    cursor: pointer;
    transition:
      opacity 0.2s ease,
      color 0.15s ease,
      border-color 0.15s ease;

    &.on {
      border-top-color: var(--color-link);
      color: var(--color-link);
    }

    &.off {
      opacity: 0.35;
    }

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: 3px;
    }
  }

  .matrix-row {
    padding: var(--space-xs) 0;
    border-top: 1px solid color-mix(in srgb, var(--color-secondary) 45%, transparent);
  }

  .category {
    align-self: start;
    margin: 0;
    padding-top: 0.3rem;
    font-size: 0.8rem;
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    text-align: left;
    color: var(--color-primary);

    // The page's heading rule has nothing to lead to in a table row
    &::after {
      display: none;
    }
  }

  // The area's name is a button too, and takes the heading's type as it is
  .area-head {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    letter-spacing: inherit;
    text-align: left;
    text-transform: inherit;
    color: inherit;
    cursor: pointer;
    transition:
      opacity 0.2s ease,
      color 0.15s ease;

    &.on {
      color: var(--color-link);
    }

    &.off {
      opacity: 0.35;
    }

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: 3px;
    }
  }

  .cell {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: 0.35rem;
    margin: 0;
    padding: 0;
    list-style: none;

    li {
      margin: 0;
    }
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    padding: 0.3em 0.6em;
    border: 1px solid color-mix(in srgb, var(--tier-color) 35%, transparent);
    border-radius: var(--border-radius);
    background: color-mix(in srgb, var(--tier-color) 7%, transparent);
    font: inherit;
    font-size: 0.8rem;
    line-height: 1.2;
    white-space: nowrap;
    color: var(--tier-color);
    transition: opacity 0.2s ease;

    &.dim {
      opacity: 0.2;
    }
  }

  // Under this width four columns of chips stop fitting, so each area becomes
  // its own block and the chips run in one line, strongest first. The colour
  // still carries the level.
  @media (max-width: vars.$breakpoint-lg) {
    .matrix-head {
      grid-template-columns: repeat(var(--levels), minmax(0, 1fr));
      column-gap: var(--space-2xs);

      > :first-child {
        display: none;
      }
    }

    .level-head {
      font-size: 0.6rem;
      letter-spacing: 0.06em;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .matrix-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
    }

    .category {
      flex: 0 0 100%;
      padding: 0 0 var(--space-3xs);
    }

    .cell {
      display: contents;
    }
  }

  // A phone has no room for both on one line, so the search drops under
  // the heading
  @media (max-width: vars.$breakpoint-md) {
    .head {
      flex-wrap: wrap;
    }

    .skills-container .head h2 {
      flex-basis: 100%;
    }

    .search {
      flex-basis: 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .chip,
    .area-head {
      transition: none;
    }
  }
</style>
