<script lang="ts">
  import { reveal } from '$/lib/client/reveal'

  interface Figure {
    value: string
    label: string
    href?: string
  }

  interface Mod {
    /** Not shown. It names the picture, and the link when there is one. */
    name: string
    image: string
    href?: string
  }

  interface Studio {
    name: string
    note?: string
    /** The studio's mark. Only its shape is used, printed in the page's ink. */
    logo?: string
    /** Width over height of the mark, so it holds its place before it loads */
    ratio?: number
  }

  interface Props {
    title: string
    kicker?: string
    lede?: string
    figure?: Figure
    mods?: Mod[]
    credits?: { heading: string, studios: Studio[] }
    /** Body markdown, rendered by the loader */
    html?: string
  }

  const { title, kicker, lede, figure, mods = [], credits, html }: Props = $props()
</script>

<section class="games" data-width="wide" use:reveal>
  <div class="sheet">
    <div class="body">
      {#if kicker}
        <p class="kicker">{kicker}</p>
      {/if}
      <h2>{title}</h2>
      {#if lede}
        <p class="lede">{lede}</p>
      {/if}
      {#if html}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
        <div class="prose">{@html html}</div>
      {/if}
    </div>

    <div class="margin">
      {#if figure}
        <svelte:element this={figure.href ? 'a' : 'div'} class="figure" href={figure.href}>
          <span class="value">{figure.value}</span>
          <span class="label">{figure.label}</span>
        </svelte:element>
      {/if}

      {#if mods.length}
        <ul class="mods">
          {#each mods as mod (mod.name)}
            <li>
              <svelte:element this={mod.href ? 'a' : 'span'} class="mod" href={mod.href}>
                <img src={mod.image} alt={mod.name} width="96" height="96" loading="lazy" decoding="async" />
              </svelte:element>
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    {#if credits}
      <div class="credits">
        <p class="credits-heading">{credits.heading}</p>
        <ul>
          {#each credits.studios as studio (studio.name)}
            <li>
              {#if studio.logo}
                <span
                  class="mark"
                  aria-hidden="true"
                  style:--mark="url('{studio.logo}')"
                  style:aspect-ratio={studio.ratio}
                ></span>
              {/if}

              <strong>{studio.name}</strong>
              {#if studio.note}
                <em>{studio.note}</em>
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </div>
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .games {
    margin-block: var(--space-xl) var(--space-2xl);
  }

  .sheet {
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    gap: var(--space-lg) var(--space-xl);
    padding-block: var(--space-xl) var(--space-lg);
    border-block: 1px solid var(--color-secondary);
  }

  .kicker {
    margin: 0 0 var(--space-2xs);
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--color-link);
  }

  // Under the block root so it outranks the shared .markdown h2 rule
  .body h2 {
    margin: 0;
    font-size: clamp(2.2rem, 4.5vw, 3.6rem);
    line-height: 1;

    &::after {
      display: none;
    }
  }

  .lede {
    margin: var(--space-xs) 0 var(--space-md);
    font-size: 1.3rem;
    line-height: 1.35;
    color: var(--color-link);
  }

  .prose :global(p) {
    margin: 0 0 var(--space-sm);
  }

  // ── The number and the two mods ──
  .margin {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-lg);
  }

  .figure {
    display: flex;
    flex-direction: column;
    align-items: center;
    color: var(--color-primary);
    text-decoration: none;

    &:hover .value {
      color: var(--color-link);
    }

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: 6px;
    }
  }

  .value {
    font-size: clamp(4rem, 9vw, 6.5rem);
    font-weight: 300;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    letter-spacing: -0.03em;
    transition: color 0.2s ease;
  }

  .label {
    margin-top: var(--space-2xs);
    font-size: 0.95rem;
    color: var(--me-pencil);
  }

  .mods {
    display: flex;
    gap: var(--space-xs);
    margin: 0;
    padding: 0;
    list-style: none;

    li {
      margin: 0;
    }

    img {
      display: block;
      width: 4.5rem;
      height: 4.5rem;
      border-radius: var(--border-radius);
    }
  }

  .mod {
    display: block;
  }

  a.mod {
    transition: translate 0.2s ease;

    &:hover {
      translate: 0 -2px;
    }

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: 3px;
    }
  }

  // ── Credits ──
  .credits {
    grid-column: 1 / -1;
    padding-top: var(--space-md);
    border-top: 1px solid var(--color-secondary);
    text-align: center;

    ul {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: flex-end;
      gap: var(--space-md) var(--space-xl);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin: 0;
    }

    strong {
      font-size: 1.15rem;
      font-weight: 450;
      color: var(--color-primary);
    }

    em {
      font-style: normal;
      font-size: 0.95rem;
      color: var(--me-pencil);
    }
  }

  // A mark is a mask over the page's ink, so three studios' colours don't
  // land on the sheet. Each fits one box, a wide wordmark and a tall badge
  // alike.
  .mark {
    display: block;
    height: 4.5rem;
    max-width: 11rem;
    margin-bottom: var(--space-xs);
    background: var(--color-primary);
    mask: var(--mark) center / contain no-repeat;
  }

  .credits-heading {
    margin: 0 0 var(--space-md);
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--me-pencil);
  }

  @media (max-width: vars.$breakpoint-lg) {
    .sheet {
      grid-template-columns: minmax(0, 1fr);
      padding-block: var(--space-lg) var(--space-md);
    }
  }
</style>
