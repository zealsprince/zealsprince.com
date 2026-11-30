<script lang="ts">
  import type { StageProps } from '$/lib/kits'
  import { arrived } from '$/lib/client/arrival'
  import { onMount } from 'svelte'

  interface Mod {
    name: string
    kind: string
    anchor: string
  }

  interface Art {
    src: string
    alt: string
    caption?: string
  }

  const { frontmatter }: StageProps = $props()

  const mods: Mod[] = $derived(frontmatter.mods ?? [])
  const art: Art | undefined = $derived(frontmatter.art)
  const lede: string | undefined = $derived(frontmatter.lede)

  // What the screen is showing. `monitor` is the feed on its own, anything
  // else is a readout laid over it.
  let view = $state('monitor')
  let typed = $state('')

  const MONITOR = 'view monitor'

  // The set is dark until the feed has loaded and the page is on screen,
  // then the tube comes on. An image that was already cached never fires
  // its load event after hydration, so the mount asks it directly.
  let feed: HTMLImageElement | undefined = $state()
  let loaded = $state(false)
  let shown = $state(false)

  const live = $derived(loaded && shown)

  onMount(() => {
    if (!feed || feed.complete)
      loaded = true

    arrived().then(() => (shown = true))
  })

  const commands = $derived(['mods', ...mods.map(mod => mod.name.toLowerCase()), MONITOR])
  const selected = $derived(mods.find(mod => mod.name.toLowerCase() === view))

  function run(command: string) {
    const word = command.trim().toLowerCase()

    if (!word)
      return

    if (word === MONITOR || word === 'monitor' || word === 'exit')
      view = 'monitor'

    else if (commands.includes(word) || word === 'help')
      view = word

    else
      view = 'unknown'

    typed = ''
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    run(typed)
  }
</script>

<div class="lc-stage">
  <div class="screen lc-crt" class:live>
    {#if art}
      <img
        bind:this={feed}
        src={art.src}
        alt={art.alt}
        width="1024"
        height="576"
        fetchpriority="high"
        decoding="async"
        onload={() => (loaded = true)}
        onerror={() => (loaded = true)}
      />
    {/if}

    <span class="osd" aria-hidden="true">CAM 01 / interior</span>
    <span class="rec" aria-hidden="true">rec</span>

    {#if view !== 'monitor'}
      <div class="readout" aria-live="polite">
        {#if view === 'mods'}
          {#if lede}
            <p class="lede">{lede}</p>
          {/if}

          <table class="dir">
            <caption class="sr-only">The mods</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Class</th>
              </tr>
            </thead>
            <tbody>
              {#each mods as mod (mod.name)}
                <tr>
                  <th scope="row"><a href="#{mod.anchor}">{mod.name}</a></th>
                  <td>{mod.kind}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        {:else if selected}
          <p class="entry">{selected.name}</p>

          <dl class="fields">
            <div><dt>Class</dt><dd>{selected.kind}</dd></div>
          </dl>

          <a class="open" href="#{selected.anchor}">&gt; open file</a>
        {:else if view === 'help'}
          <p class="lede">Commands</p>

          <ul class="help">
            {#each commands as command (command)}
              <li>&gt; {command}</li>
            {/each}
          </ul>
        {:else}
          <p class="lede">No such entry. Try "help".</p>
        {/if}
      </div>
    {/if}
  </div>

  <form class="console" onsubmit={submit}>
    <label class="line">
      <span class="caret" aria-hidden="true">&gt;</span>
      <span class="sr-only">Terminal command</span>
      <input
        bind:value={typed}
        type="text"
        placeholder="help"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
      />
    </label>

    <div class="keys">
      {#each commands as command (command)}
        <button
          type="button"
          class:on={view === command || (command === MONITOR && view === 'monitor')}
          onclick={() => run(command)}
        >{command}</button>
      {/each}
    </div>
  </form>
</div>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .lc-stage {
    // The console under the screen, so the screen can give up exactly that
    // much of the stage height
    --console: 3.25rem;
    --ratio: 16 / 9;

    width: min(100%, calc((var(--stage-height) - var(--console)) * var(--ratio)), 60rem);
    display: grid;
    gap: var(--space-xs);
  }

  // ── Screen ──
  .screen {
    position: relative;
    isolation: isolate;
    aspect-ratio: var(--ratio);
    overflow: hidden;
    background: #050302;
    border: 10px solid #18110d;
    border-radius: 6px;
    box-shadow:
      0 0 0 1px #3a2620,
      0 30px 60px -30px rgb(0 0 0 / 0.8);

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      filter: saturate(0.9) contrast(1.05);
    }
  }

  .osd,
  .rec {
    position: absolute;
    z-index: 4;
    top: 0.6rem;
    font-family: var(--lc-display);
    font-size: 1.15rem;
    line-height: 1;
    color: #f6e7d0;
    text-transform: uppercase;
    text-shadow: 0 0 4px rgb(0 0 0 / 0.9);
  }

  .osd {
    left: 0.75rem;
  }

  .rec {
    right: 0.75rem;

    &::before {
      content: '';
      display: inline-block;
      width: 0.55em;
      height: 0.55em;
      margin-right: 0.35em;
      border-radius: 50%;
      background: #e8503f;
      box-shadow: 0 0 6px #e8503f;
    }
  }

  // ── Readout ──
  // Always the dark terminal, in both themes. It is text on the glass, and the
  // feed has to stay visible behind it.
  .readout {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: var(--space-sm);
    padding: var(--space-lg) clamp(var(--space-sm), 6%, var(--space-xl));
    background: rgb(8 5 4 / 0.84);
    color: #e3d3bd;
    overflow-y: auto;
  }

  .lede {
    margin: 0;
    max-width: 44ch;
    line-height: 1.6;
  }

  .entry {
    margin: 0;
    font-family: var(--lc-display);
    font-size: clamp(2.2rem, 6vw, 4rem);
    line-height: 0.9;
    text-transform: uppercase;
    color: #f6e7d0;
  }

  .fields {
    margin: 0;
    display: grid;
    gap: 0.2rem;
    font-size: 0.85rem;

    div {
      display: grid;
      grid-template-columns: 11ch 1fr;
    }

    dt {
      opacity: 0.65;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }

    dd {
      margin: 0;
    }
  }

  .open {
    width: fit-content;
    font-family: var(--lc-display);
    font-size: 1.5rem;
    line-height: 1;
    text-transform: uppercase;
    color: #e8503f;
  }

  .help {
    list-style: none;
    margin: 0;
    padding: 0;
    line-height: 1.7;
  }

  .dir {
    width: 100%;
    max-width: 34rem;
    border-collapse: collapse;
    font-size: 0.82rem;

    th,
    td {
      padding: 0.45em 0.75em 0.45em 0;
      text-align: left;
      white-space: nowrap;
      border-bottom: 1px dashed rgb(227 211 189 / 0.35);
    }

    thead th {
      font-size: 0.68rem;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      opacity: 0.65;
    }

    td:last-child,
    th:last-child {
      text-align: right;
      padding-right: 0;
    }

    a {
      color: #e8503f;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
  }

  // ── Console ──
  .console {
    min-height: var(--console);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2xs) var(--space-sm);
    padding: var(--space-2xs) var(--space-xs);
    background: var(--lc-panel);
    border: 1px solid var(--lc-line);
  }

  .line {
    flex: 1 1 8rem;
    display: flex;
    align-items: center;
    gap: var(--space-2xs);
    font-family: var(--lc-display);
    font-size: 1.4rem;
    line-height: 1;
    color: var(--color-link);
  }

  input {
    flex: 1;
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    text-transform: uppercase;
    color: var(--color-primary);
    caret-color: var(--color-link);

    &::placeholder {
      color: var(--lc-dim);
      opacity: 0.7;
    }

    &:focus {
      outline: none;
    }
  }

  .keys {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2xs);
  }

  button {
    padding: 0.3em 0.7em;
    border: 1px solid var(--lc-line);
    background: none;
    font: inherit;
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--color-text);
    cursor: pointer;

    &:hover,
    &.on {
      border-color: var(--color-link);
      color: var(--color-link);
    }
  }

  // ── Paper ──
  // The feed as a print in a white border, the console as the form under it
  :global(:root.light) .screen {
    border: 10px solid #fbf8f1;
    border-radius: 0;
    box-shadow:
      0 0 0 1px rgb(42 34 25 / 0.2),
      0 22px 40px -24px rgb(40 25 10 / 0.55);
  }

  :global(:root.light) .rec {
    display: none;
  }

  // ── Motion ──
  // Only when app.html stamped `reveal`, which it skips under reduced motion.
  // Nothing here flashes faster than once a second.
  :global(.reveal:root.dark) .screen::before {
    content: '';
    position: absolute;
    inset: -20% 0 auto;
    height: 20%;
    z-index: 2;
    pointer-events: none;
    background: linear-gradient(to bottom, transparent, rgb(246 231 208 / 0.06), transparent);
    animation: roll 8s linear infinite;
  }

  // One tear every eleven seconds, a tenth of a second long
  :global(.reveal:root.dark) .screen img {
    animation: tear 11s steps(1) infinite;
  }

  // The opening: a dark tube, then the picture comes on the way a CRT's
  // does, a bright line across the middle that opens out to the full frame,
  // and the overlay blinks on after it
  :global(.reveal) .screen:not(.live) :is(img, .osd, .rec) {
    opacity: 0;
  }

  :global(.reveal) .screen.live img {
    animation: power-on 0.95s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
  }

  :global(.reveal:root.dark) .screen.live img {
    animation:
      power-on 0.95s cubic-bezier(0.2, 0.8, 0.2, 1) backwards,
      tear 11s steps(1) 0.95s infinite;
  }

  :global(.reveal) .screen.live :is(.osd, .rec) {
    animation: overlay-on 0.4s steps(2, jump-none) 0.95s backwards;
  }

  // Every step lists the same three filters as the picture's own, in the
  // same order, or the browser can't blend between them and the brightness
  // drops in one jump
  @keyframes power-on {
    0% {
      transform: scale(0.5, 0.004);
      filter: brightness(6) saturate(0) contrast(1.05);
    }

    35% {
      transform: scale(1, 0.004);
      filter: brightness(6) saturate(0) contrast(1.05);
    }

    75% {
      transform: scale(1, 1);
      filter: brightness(2) saturate(0.5) contrast(1.05);
    }

    100% {
      transform: scale(1, 1);
      filter: brightness(1) saturate(0.9) contrast(1.05);
    }
  }

  @keyframes overlay-on {
    from { opacity: 0; }
  }

  @keyframes roll {
    to { translate: 0 600%; }
  }

  @keyframes tear {
    0%, 95.9% { translate: 0 0; }
    96% { translate: 6px 0; filter: saturate(1.4) hue-rotate(-14deg); }
    96.9% { translate: 0 0; filter: none; }
  }

  // The keys wrap under the prompt on a phone, so the console is two rows
  @media (max-width: vars.$breakpoint-md) {
    // A taller screen too, or the readout has nowhere to go
    .lc-stage {
      --console: 6rem;
      --ratio: 4 / 3;
    }

    .readout {
      padding: var(--space-md) var(--space-sm);
      gap: var(--space-xs);
    }

    .dir {
      font-size: 0.72rem;
    }
  }
</style>
