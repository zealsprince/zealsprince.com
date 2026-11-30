<script lang="ts">
  import { accentStyle, resolveAccent } from '$/lib/accents'
  import { reveal } from '$/lib/client/reveal'
  import { playWhenNear } from '$/lib/client/video'
  import { ArrowRight } from '@lucide/svelte'

  interface Icon {
    src: string
    alt: string
  }

  interface Stat {
    value: string
    label: string
  }

  interface Props {
    title: string
    /** Small line above the title, e.g. "Music player, Rust on gpui" */
    kicker?: string
    lede?: string
    href?: string
    cta?: string
    /** Key into the accent map, or a colour */
    accent?: string
    /** Which side the media sits on at desktop width */
    align?: 'left' | 'right'
    image?: string
    /** Dark theme counterpart of `image`; the theme class decides which shows */
    imageDark?: string
    alt?: string
    fit?: 'cover' | 'contain'
    /** Border and shadow around the image, for screenshots. Off for logos. */
    frame?: boolean
    /**
     * Use the image as a mask filled with the accent colour, for monochrome
     * line art and marks that carry no colour of their own.
     */
    mask?: boolean
    /** Aspect ratio of a masked image, since a mask has no intrinsic size */
    ratio?: string
    /** A cluster of small square images instead of one picture */
    icons?: Icon[]
    video?: string
    poster?: string
    stats?: Stat[]
    /** Body markdown, rendered by the loader */
    html?: string
  }

  const {
    title,
    kicker,
    lede,
    href,
    cta = 'Read more',
    accent,
    align = 'left',
    image,
    imageDark,
    alt = '',
    fit = 'cover',
    frame = true,
    mask = false,
    ratio = '16 / 9',
    icons = [],
    video,
    poster,
    stats = [],
    html,
  }: Props = $props()

  const style = $derived(accentStyle(resolveAccent(accent)))
  const external = $derived(!!href && /^https?:\/\//.test(href))
  const hasMedia = $derived(!!(video || image || icons.length))
</script>

<section class="feature feature--{align}" class:has-media={hasMedia} {style} use:reveal>
  {#if hasMedia}
    <div class="media" class:framed={frame && !icons.length} class:contain={fit === 'contain'}>
      {#if video}
        <video src={video} {poster} muted loop playsinline preload="none" use:playWhenNear></video>
      {:else if image && mask}
        <div class="mask" role="img" aria-label={alt} style="--mask:url('{image}');--ratio:{ratio}"></div>
      {:else if image}
        <img src={image} {alt} class:light-only={!!imageDark} loading="lazy" decoding="async" />
        {#if imageDark}
          <img src={imageDark} {alt} class="dark-only" loading="lazy" decoding="async" />
        {/if}
      {:else}
        <div class="icons">
          {#each icons as icon (icon.src)}
            <img src={icon.src} alt={icon.alt} loading="lazy" decoding="async" />
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  <div class="body">
    {#if kicker}
      <p class="kicker">{kicker}</p>
    {/if}

    <h3 class="title">
      {#if href}
        <a {href} target={external ? '_blank' : undefined} rel={external ? 'noopener' : undefined}>{title}</a>
      {:else}
        {title}
      {/if}
    </h3>

    {#if lede}
      <p class="lede">{lede}</p>
    {/if}

    {#if html}
      <div class="copy">
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
        {@html html}
      </div>
    {/if}

    {#if stats.length || href}
      <div class="foot">
        {#each stats as stat (stat.label)}
          <div class="stat">
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        {/each}

        {#if href}
          <a class="cta" {href} target={external ? '_blank' : undefined} rel={external ? 'noopener' : undefined}>
            {cta}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        {/if}
      </div>
    {/if}
  </div>
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .feature {
    --accent: var(--accent-light, var(--color-link));
    --glow-x: 15%;

    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-lg);
    align-items: center;
    margin-block: var(--space-lg);
    padding: var(--space-lg);
    border: 1px solid color-mix(in srgb, var(--color-secondary) 70%, transparent);
    border-radius: calc(var(--border-radius) * 2);
    overflow: hidden;
    // The accent shows up as a soft wash behind the media side, so each panel
    // carries its project's colour without the page palette changing.
    background:
      radial-gradient(
        70% 90% at var(--glow-x) 30%,
        color-mix(in srgb, var(--accent) 18%, transparent),
        transparent 70%
      ),
      color-mix(in srgb, var(--color-background) 55%, transparent);
    transition: border-color 0.3s ease;

    &:hover {
      border-color: color-mix(in srgb, var(--accent) 50%, var(--color-secondary));
    }

    &.has-media {
      grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    }

    &--right {
      --glow-x: 85%;

      &.has-media {
        grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
      }

      .media {
        order: 2;
      }
    }
  }

  :global(:root.dark) .feature {
    --accent: var(--accent-dark, var(--color-link));
  }

  .media {
    min-width: 0;

    img,
    video {
      display: block;
      width: 100%;
      height: auto;
    }

    &.framed img,
    &.framed video {
      border: 1px solid color-mix(in srgb, var(--color-secondary) 60%, transparent);
      border-radius: var(--border-radius);
      box-shadow: 0 24px 48px -24px color-mix(in srgb, var(--accent) 55%, black);
    }

    &.contain img {
      max-height: 20rem;
      object-fit: contain;
    }
  }

  // Line art in the accent colour
  .mask {
    width: 100%;
    aspect-ratio: var(--ratio);
    background: var(--accent);
    mask: var(--mask) center / contain no-repeat;
  }

  // A fan of squares, each tilted a little the other way from its neighbour
  .icons {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-sm);
    padding: var(--space-sm);

    img {
      width: clamp(5.5rem, 34%, 9rem);
      aspect-ratio: 1;
      object-fit: cover;
      border: 1px solid color-mix(in srgb, var(--color-secondary) 60%, transparent);
      border-radius: var(--border-radius);
      box-shadow: 0 16px 32px -16px color-mix(in srgb, var(--accent) 60%, black);
      transition: transform 0.3s ease;

      &:nth-child(odd) {
        transform: rotate(-4deg);
      }

      &:nth-child(even) {
        transform: rotate(4deg) translateY(0.75rem);
      }
    }

    &:hover img {
      transform: none;
    }
  }

  .body {
    min-width: 0;
  }

  .kicker {
    margin: 0 0 var(--space-2xs);
    font-size: 0.75rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--accent);
  }

  // Plain heading, no rule after it: that treatment belongs to the section
  // headings this panel sits under.
  .title {
    display: block;
    margin: 0 0 var(--space-xs);
    font-size: calc(var(--font-size-md) * 0.9);
    font-weight: var(--font-weight-light);
    line-height: 1.1;
    text-transform: uppercase;
    color: var(--color-primary);

    &::after {
      display: none;
    }

    a {
      color: inherit;
      text-decoration: none;
      transition: color 0.2s ease;

      &:hover {
        color: var(--accent);
      }
    }
  }

  // Narrow column, so ragged right rather than the justified body copy
  .lede {
    margin: 0 0 var(--space-sm);
    font-size: 1.1rem;
    line-height: 1.5;
    text-align: start;
    color: var(--color-primary);
  }

  .copy {
    font-size: 0.95rem;

    :global(p) {
      text-align: start;
      hyphens: manual;
    }

    :global(p:last-child) {
      margin-bottom: 0;
    }
  }

  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: var(--space-md);
    margin-top: var(--space-md);
    padding-top: var(--space-sm);
    border-top: 1px solid color-mix(in srgb, var(--color-secondary) 50%, transparent);
  }

  .stat {
    display: flex;
    flex-direction: column;

    strong {
      font-size: 1.6rem;
      font-weight: var(--font-weight-light);
      line-height: 1;
      color: var(--accent);
    }

    span {
      font-size: 0.7rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      opacity: 0.7;
    }
  }

  .cta {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    margin-left: auto;
    padding: 0.45rem 0.9rem;
    border: 1px solid color-mix(in srgb, var(--accent) 50%, transparent);
    border-radius: 999px;
    font-size: 0.85rem;
    color: var(--accent);
    text-decoration: none;
    transition:
      background-color 0.2s ease,
      color 0.2s ease,
      border-color 0.2s ease;

    &:hover {
      background-color: var(--accent);
      border-color: var(--accent);
      color: var(--color-background);
    }
  }

  @media (max-width: vars.$breakpoint-lg) {
    .feature,
    .feature.has-media,
    .feature--right.has-media {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-md);
      padding: var(--space-md);
    }

    .feature--right .media {
      order: 0;
    }

    .cta {
      margin-left: 0;
      width: 100%;
      justify-content: center;
    }
  }
</style>
