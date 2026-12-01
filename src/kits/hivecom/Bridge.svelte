<script lang="ts">
  import { reveal } from '$/lib/client/reveal'
  import { onMount } from 'svelte'

  interface Props {
    html?: string
  }

  const { html }: Props = $props()

  type Network = 'irc' | 'discord' | 'telegram' | 'matrix'

  interface Line {
    id: number
    nick: string
    text: string
    /** Where it was typed, which decides how the other networks label it */
    from: Network
  }

  // Labels and nick formats from the matterbridge config the fleet runs.
  // IRC gets relayed lines as nick/label through Ergo's RELAYMSG, Matrix
  // prefixes the protocol, Telegram bolds the nick. Discord posts through a
  // webhook under the sender's name.
  const NETWORKS: Record<Network, { name: string, label: string, how: string }> = {
    irc: { name: 'IRC', label: 'hive', how: 'Ergo, RELAYMSG as nick/label' },
    discord: { name: 'Discord', label: 'cord', how: 'webhook, posts as the sender' },
    telegram: { name: 'Telegram', label: 'tele', how: 'bot, bold nick' },
    matrix: { name: 'Matrix', label: 'mat', how: 'bridge user, protocol->nick' },
  }

  const ORDER: Network[] = ['irc', 'discord', 'telegram', 'matrix']
  const KEEP = 3
  const NICK = 'you'

  let source: Network = $state('discord')
  let draft = $state('anyone up for a game tonight?')
  let sent: Line[] = $state([{ id: 0, nick: NICK, text: 'anyone up for a game tonight?', from: 'discord' }])
  // Which panes have received each line, so the relay can land one network at a time
  let arrived: Record<number, Network[]> = $state({ 0: [...ORDER] })
  let pulse: Network | undefined = $state()
  let flying = $state(false)
  let nextId = 1
  let reduced = false

  onMount(() => {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  function linesFor(network: Network) {
    return sent.filter(line => arrived[line.id]?.includes(network)).slice(-KEEP)
  }

  function send(event: SubmitEvent) {
    event.preventDefault()

    const text = draft.trim().slice(0, 140)
    if (!text)
      return

    const line: Line = { id: nextId++, nick: NICK, text, from: source }
    const others = ORDER.filter(network => network !== source)

    sent = [...sent, line].slice(-8)
    arrived = { ...arrived, [line.id]: [source] }

    if (reduced) {
      arrived = { ...arrived, [line.id]: [...ORDER] }
      return
    }

    // Into matterbridge, then out to the rest a beat apart
    flying = true
    pulse = source

    others.forEach((network, index) => {
      setTimeout(() => {
        arrived = { ...arrived, [line.id]: [...(arrived[line.id] ?? []), network] }
        pulse = network

        if (index === others.length - 1) {
          setTimeout(() => {
            flying = false
            pulse = undefined
          }, 500)
        }
      }, 650 + index * 280)
    })
  }
</script>

{#snippet message(network: Network, line: Line)}
  {@const own = line.from === network}
  {@const origin = NETWORKS[line.from]}
  {#if network === 'irc'}
    <span class="irc-nick">&lt;{own ? line.nick : `${line.nick}/${origin.label}`}&gt;</span> {line.text}
  {:else if network === 'discord'}
    <span class="dc-author">{line.nick}{#if !own}<em>app</em>{/if}</span>
    <span class="dc-text">{line.text}</span>
  {:else if network === 'telegram'}
    {#if own}
      {line.text}
    {:else}
      <span class="tg-from">bridge</span><b>{line.nick}</b>: {line.text}
    {/if}
  {:else}
    {#if own}
      <span class="mx-from">{line.nick}</span>{line.text}
    {:else}
      <span class="mx-from">bridge</span>{line.from}-&gt;{line.nick}: {line.text}
    {/if}
  {/if}
{/snippet}

<figure class="hc-bridge" data-width="wide" use:reveal>
  <form class="composer" onsubmit={send}>
    <fieldset>
      <legend>Send from</legend>
      {#each ORDER as network (network)}
        <label class:active={source === network}>
          <input type="radio" name="hc-bridge-source" value={network} bind:group={source} />
          {NETWORKS[network].name}
        </label>
      {/each}
    </fieldset>

    <div class="input">
      <label for="hc-bridge-text" class="sr-only">Message</label>
      <span class="prompt" aria-hidden="true">&gt;</span>
      <input id="hc-bridge-text" type="text" maxlength="140" autocomplete="off" bind:value={draft} />
      <button type="submit">send</button>
    </div>
  </form>

  <div class="board" class:flying>
    <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <line x1="25" y1="25" x2="50" y2="50" class:hot={pulse === 'irc'} />
      <line x1="75" y1="25" x2="50" y2="50" class:hot={pulse === 'discord'} />
      <line x1="25" y1="75" x2="50" y2="50" class:hot={pulse === 'telegram'} />
      <line x1="75" y1="75" x2="50" y2="50" class:hot={pulse === 'matrix'} />
    </svg>

    {#each ORDER as network (network)}
      <section class="pane {network}" class:hot={pulse === network} aria-label="{NETWORKS[network].name} view">
        <header>
          <span class="name">{NETWORKS[network].name}</span>
          <span class="how">{NETWORKS[network].how}</span>
        </header>
        <ol aria-live="polite">
          {#each linesFor(network) as line (line.id)}
            <li>{@render message(network, line)}</li>
          {/each}
        </ol>
      </section>
    {/each}

    <div class="hub" aria-hidden="true">
      <span>matterbridge</span>
    </div>
  </div>

  {#if html}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
    <figcaption>{@html html}</figcaption>
  {/if}
</figure>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .hc-bridge {
    margin: var(--space-lg) 0 var(--space-xl);
    font-family: var(--font-family);
    font-size: 0.82rem;
  }

  // ── Composer ──
  .composer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-sm);
    margin-bottom: var(--space-md);
  }

  fieldset {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin: 0;
    padding: 0;
    border: none;

    legend {
      float: left;
      margin-right: var(--space-xs);
      padding: 0.35rem 0;
      color: var(--color-text);
      opacity: 0.7;
    }

    label {
      position: relative;
      padding: 0.35rem 0.7rem;
      border: 1px solid var(--hc-line);
      border-radius: 2px;
      cursor: pointer;
      color: var(--color-text);
      transition:
        border-color 0.15s ease,
        background 0.15s ease;

      &:hover {
        border-color: var(--color-link);
      }

      &.active {
        background: var(--color-link);
        border-color: var(--color-link);
        color: var(--hc-on-accent);
      }

      &:has(input:focus-visible) {
        outline: 2px solid var(--color-link);
        outline-offset: 2px;
      }
    }

    input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
  }

  .input {
    flex: 1 1 18rem;
    display: flex;
    align-items: center;
    gap: var(--space-2xs);
    padding: 0.2rem 0.2rem 0.2rem 0.7rem;
    border: 1px solid var(--hc-line);
    background: var(--hc-panel);

    &:focus-within {
      border-color: var(--color-link);
    }

    .prompt {
      color: var(--color-link);
      font-family: var(--font-mono);
    }

    input {
      flex: 1;
      min-width: 0;
      padding: 0.35rem 0;
      border: none;
      background: none;
      color: var(--color-primary);
      font: inherit;
      font-family: var(--font-mono);
      outline: none;
    }

    button {
      padding: 0.35rem 0.8rem;
      border: none;
      background: var(--color-link);
      color: var(--hc-on-accent);
      font: inherit;
      cursor: pointer;

      &:focus-visible {
        outline: 2px solid var(--color-primary);
        outline-offset: 2px;
      }
    }
  }

  // ── Board: four clients around the bridge ──
  .board {
    position: relative;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-xl) var(--space-2xl);
  }

  .wires {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;

    line {
      stroke: var(--hc-line);
      stroke-width: 1;
      vector-effect: non-scaling-stroke;
      transition: stroke 0.2s ease;

      &.hot {
        stroke: var(--color-link);
        stroke-dasharray: 4 4;
        animation: wire 0.5s linear infinite;
      }
    }
  }

  @keyframes wire {
    to {
      stroke-dashoffset: -8;
    }
  }

  .hub {
    position: absolute;
    top: 50%;
    left: 50%;
    translate: -50% -50%;
    padding: 0.4rem 0.8rem;
    border: 1px solid var(--color-link);
    background: var(--color-background);
    color: var(--color-link);
    white-space: nowrap;
    transition: box-shadow 0.2s ease;
  }

  .flying .hub {
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--color-link) 25%, transparent);
  }

  .pane {
    position: relative;
    z-index: 1;
    min-height: 9.5rem;
    border: 1px solid var(--hc-line);
    background: var(--hc-panel);
    transition: border-color 0.2s ease;

    &.hot {
      border-color: var(--color-link);
    }

    header {
      display: flex;
      justify-content: space-between;
      gap: var(--space-xs);
      padding: 0.45rem 0.7rem;
      border-bottom: 1px solid var(--hc-line);

      .name {
        color: var(--color-primary);
        font-weight: 600;
      }

      .how {
        opacity: 0.65;
        text-align: right;
      }
    }

    ol {
      margin: 0;
      padding: 0.55rem 0.7rem;
      list-style: none;
      display: grid;
      gap: 0.45rem;
    }

    li {
      margin: 0;
      line-height: 1.45;
      overflow-wrap: anywhere;
      animation: land 0.3s ease-out;
    }
  }

  @keyframes land {
    from {
      opacity: 0;
      translate: 0 4px;
    }
  }

  // Each pane borrows a hint of its client's look. IRC and the Matrix relay
  // lines are literal chat output, so they keep the monospace.
  .irc li,
  .matrix li {
    font-family: var(--font-mono);
  }

  .irc-nick {
    color: var(--color-link);
  }

  .discord li {
    display: grid;
  }

  .dc-author {
    color: var(--color-primary);
    font-weight: 600;

    em {
      margin-left: 0.4rem;
      padding: 0 0.25rem;
      border-radius: 3px;
      background: color-mix(in srgb, var(--color-text) 18%, transparent);
      font-size: 0.65rem;
      font-style: normal;
      text-transform: uppercase;
      vertical-align: 1px;
    }
  }

  .telegram li {
    width: fit-content;
    max-width: 100%;
    padding: 0.3rem 0.55rem;
    border-radius: 0.6rem 0.6rem 0.6rem 0.15rem;
    background: color-mix(in srgb, var(--color-text) 9%, transparent);
  }

  .tg-from,
  .mx-from {
    display: block;
    font-size: 0.7rem;
    color: var(--color-link);
  }

  .matrix .mx-from {
    display: inline;
    margin-right: 0.5rem;
    font-weight: 600;
  }

  figcaption {
    margin-top: var(--space-md);
    font-size: 0.85rem;
    opacity: 0.8;

    :global(p) {
      margin: 0;
      text-align: start;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .pane li,
    .wires line.hot {
      animation: none;
    }
  }

  // On a phone the four clients stack, so the bridge becomes a rail down
  // their left side: the hub at its head, and a tap off it to each client
  @media (max-width: vars.$breakpoint-md) {
    .board {
      --rail: 0.6rem;
      --inset: 1.5rem;
      --tap: 1.35rem;

      grid-template-columns: 1fr;
      gap: var(--space-sm);
      padding: 3.1rem 0 0 var(--inset);

      &::before {
        content: '';
        position: absolute;
        top: 0;
        bottom: 0;
        left: var(--rail);
        border-left: 1px solid var(--hc-line);
      }
    }

    .wires {
      display: none;
    }

    .hub {
      top: 0.6rem;
      left: 0;
      translate: none;
      z-index: 1;
    }

    .pane::before {
      content: '';
      position: absolute;
      top: var(--tap);
      right: 100%;
      width: calc(var(--inset) - var(--rail));
      border-top: 1px solid var(--hc-line);
      transition: border-color 0.2s ease;
    }

    .pane.hot::before {
      border-color: var(--color-link);
    }

    // The rail stops at the last tap
    .pane:last-of-type::after {
      content: '';
      position: absolute;
      top: calc(var(--tap) + 1px);
      bottom: -1px;
      left: calc(var(--rail) - var(--inset) - 2px);
      width: 3px;
      background: var(--color-background);
    }

    .pane {
      min-height: 0;
    }
  }
</style>
