<script lang="ts">
  import { reveal } from '$/lib/client/reveal'
  import { ArrowUpRight } from '@lucide/svelte'
  import { REEL } from './data'

  let index = $state(0)

  // The embed only exists after a click, so nothing loads from YouTube until
  // someone asks for it
  let playing = $state(false)

  let strip: HTMLElement

  const clip = $derived(REEL[index])

  function pad(n: number) {
    return String(Math.floor(n)).padStart(2, '0')
  }

  function select(next: number) {
    index = (next + REEL.length) % REEL.length
    playing = false

    // Keep the active frame in view on the strip without scrolling the page
    const frame = strip?.children[index] as HTMLElement | undefined

    if (frame && strip)
      strip.scrollTo({ left: frame.offsetLeft - strip.clientWidth / 2 + frame.clientWidth / 2, behavior: 'smooth' })
  }
</script>

<section class="reel" data-width="full" aria-label="Music visuals" use:reveal>
  <div class="inner">
    <div class="viewer" role="group" aria-roledescription="carousel" aria-label="{index + 1} of {REEL.length}">
      <div class="readout">
        <span><span class="gold">{pad(index + 1)}</span> / {pad(REEL.length)}</span>
        <span>{clip.year}</span>
      </div>

      <div class="frame">
        {#if playing}
          <iframe
            src="https://www.youtube-nocookie.com/embed/{clip.video}?autoplay=1&rel=0"
            title="{clip.artist}, {clip.title}"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowfullscreen
          ></iframe>
        {:else}
          {#each REEL as item, i (item.video)}
            <img
              class:active={i === index}
              src={item.image}
              alt={i === index ? `${item.artist}, ${item.title}` : ''}
              width="1280"
              height="720"
              loading="lazy"
              decoding="async"
            />
          {/each}
          <div class="scan" aria-hidden="true"></div>
          <button type="button" class="play" onclick={() => (playing = true)} aria-label="Play {clip.artist}, {clip.title}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
          </button>
        {/if}
      </div>
    </div>

    <div class="caption">
      <div class="text" aria-live="polite">
        <p class="artist">{clip.artist}</p>
        <h3>{clip.title}</h3>
        {#if clip.note}
          <p class="note">{clip.note}</p>
        {/if}
      </div>

      <div class="controls">
        <button type="button" onclick={() => select(index - 1)} aria-label="Previous clip">Prev</button>
        <button type="button" onclick={() => select(index + 1)} aria-label="Next clip">Next</button>
        <a class="watch" href="https://www.youtube.com/watch?v={clip.video}">
          Watch on YouTube
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </div>
    </div>

    <ol class="strip" bind:this={strip} aria-label="All clips">
      {#each REEL as item, i (item.video)}
        <li>
          <button
            type="button"
            class:active={i === index}
            aria-current={i === index}
            onclick={() => select(i)}
          >
            <img src={item.image} alt="" width="160" height="90" loading="lazy" decoding="async" />
            <span>{item.year} {item.artist}, {item.title}</span>
          </button>
        </li>
      {/each}
    </ol>
  </div>
</section>

<style lang="scss">
  // The film band. Dark in both themes, a reel is always projected.
  .reel {
    margin-block: var(--space-lg) var(--space-xl);
    padding-block: var(--space-lg);
    background: var(--cat-film);
    color: var(--cat-film-text);
  }

  .inner {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(16rem, 22rem);
    gap: var(--space-md) var(--space-lg);
    max-width: var(--page-max);
    margin-inline: auto;
    padding-inline: var(--gutter);
  }

  .gold {
    color: var(--cat-gold);
  }

  .readout {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-sm);
    padding-block: var(--space-2xs);
    font-size: 0.7rem;
    letter-spacing: 0.16em;
    color: var(--cat-film-dim);
    font-variant-numeric: tabular-nums;
  }

  .frame {
    position: relative;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    background: #000;

    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: 0;
      transition: opacity 0.5s ease;
    }

    img.active {
      opacity: 1;
    }

    iframe {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
    }
  }

  .play {
    position: absolute;
    inset: 0;
    margin: auto;
    display: grid;
    place-items: center;
    width: 4.5rem;
    height: 4.5rem;
    padding: 0;
    border: 1px solid rgba(254, 206, 126, 0.5);
    border-radius: 50%;
    background: rgba(13, 13, 13, 0.6);
    color: var(--cat-gold);
    cursor: pointer;
    transition:
      background 0.15s ease,
      transform 0.15s ease;

    svg {
      width: 45%;
      height: 45%;
      fill: currentColor;
    }

    &:hover,
    &:focus-visible {
      background: rgba(254, 206, 126, 0.2);
      transform: scale(1.06);
    }
  }

  // Scanlines and a vignette. The stills are YouTube thumbnails, and this
  // keeps them reading as frames off a screen rather than soft jpegs.
  .scan {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background:
      radial-gradient(ellipse at center, transparent 55%, rgba(0, 0, 0, 0.55)),
      repeating-linear-gradient(to bottom, rgba(0, 0, 0, 0.18) 0 1px, transparent 1px 3px);
  }

  .caption {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: var(--space-md);
    padding-bottom: var(--space-lg);
  }

  .artist {
    margin: 0;
    font-size: 0.8rem;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--cat-gold);
  }

  .text h3 {
    margin: var(--space-2xs) 0 0;
    font-size: clamp(1.4rem, 2.6vw, 2rem);
    font-weight: 300;
    line-height: 1.15;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--cat-film-text);

    // The shell's markdown heading rule would draw a line after this
    &::after {
      display: none;
    }
  }

  .note {
    margin: var(--space-sm) 0 0;
    color: var(--cat-film-dim);
    line-height: 1.5;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2xs);

    button,
    .watch {
      padding: 0.4rem 0.9rem;
      border: 1px solid rgba(254, 206, 126, 0.35);
      border-radius: 999px;
      background: rgba(254, 206, 126, 0.06);
      color: var(--cat-gold);
      font: inherit;
      font-size: 0.8rem;
      letter-spacing: 0.08em;
      text-decoration: none;
      cursor: pointer;
      transition:
        background 0.15s ease,
        border-color 0.15s ease;

      &:hover {
        border-color: var(--cat-gold);
        background: rgba(254, 206, 126, 0.16);
        color: var(--cat-gold) !important;
      }
    }

    // The arrow is an icon: iOS draws the arrow character as an emoji
    .watch {
      display: inline-flex;
      align-items: center;
      gap: 0.3em;
    }
  }

  // Sprocket holes top and bottom, punched with a repeating gradient
  .strip {
    // Positioned, so a frame's offsetLeft is measured from the strip
    position: relative;
    grid-column: 1 / -1;
    display: flex;
    gap: 6px;
    margin: 0;
    padding: 18px 6px;
    list-style: none;
    overflow-x: auto;
    scrollbar-width: thin;
    scrollbar-color: rgba(254, 206, 126, 0.4) transparent;
    background:
      repeating-linear-gradient(to right, transparent 0 8px, rgba(255, 255, 245, 0.16) 8px 18px, transparent 18px 26px) top 5px left / 100% 7px no-repeat,
      repeating-linear-gradient(to right, transparent 0 8px, rgba(255, 255, 245, 0.16) 8px 18px, transparent 18px 26px) bottom 5px left / 100% 7px no-repeat,
      #141414;
    background-attachment: local, local, scroll;

    li {
      flex: none;
      margin: 0;
    }

    button {
      display: block;
      padding: 0;
      border: 0;
      background: none;
      cursor: pointer;
      opacity: 0.45;
      outline-offset: -2px;
      transition: opacity 0.2s ease;

      &:hover,
      &.active {
        opacity: 1;
      }

      &.active img {
        outline: 2px solid var(--cat-gold);
        outline-offset: -2px;
      }
    }

    img {
      display: block;
      width: 128px;
      height: 72px;
      object-fit: cover;
    }

    span {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }

  @media (max-width: 900px) {
    .inner {
      grid-template-columns: minmax(0, 1fr);
    }

    .caption {
      padding-bottom: 0;
    }
  }
</style>
