<script lang="ts">
  import { reveal } from '$/lib/client/reveal'

  // An excerpt of the real services block, trimmed, in the file's order.
  // servers.nix is private: the host name, anything that points at a secret
  // and the hardening in front of it all stay out. Only what the community
  // uses directly is listed.
  const SERVICES = [
    { comment: 'coms' },
    { name: 'ergochat', note: 'Ergo, the IRC server. The primary chat, and the reference Uplink for Orbit.' },
    { name: 'orbit-depot', note: 'Depot, Orbit\'s storage gateway. With the auth bridge, the first piece of Orbit in production.' },
    { name: 'matterbridge', note: 'Relays the Discord, Telegram and Matrix rooms into the IRC channels and back.' },
    { name: 'teamspeak3', note: 'Voice. What Hivecom started as, on a Raspberry Pi in 2013.' },
    { gap: true },
    { name: 'syncplay', note: 'Keeps movie nights in sync, everyone pausing on the same frame.' },
    { gap: true },
    { name: 'discord-bot', note: 'One of a handful of community bots.' },
    { name: 'netdata', note: 'Monitoring for the host and everything on it.' },
  ] as const

  type Service = Extract<(typeof SERVICES)[number], { name: string }>

  let active: Service['name'] = $state('ergochat')

  const current = $derived(SERVICES.find(row => 'name' in row && row.name === active) as Service)
</script>

<figure class="hc-fleet hc-band" data-width="wide" use:reveal>
  <div class="file">
    <div class="tab">
      <span class="dot" aria-hidden="true"></span>
      services/default.nix
    </div>

    <div class="code">
      <div class="ln"><span class="k">services</span> = &#123;</div>
      {#each SERVICES as row, index (index)}
        {#if 'gap' in row}
          <div class="ln gap"></div>
        {:else if 'comment' in row}
          <div class="ln in"><span class="c"># {row.comment}</span></div>
        {:else}
          <div class="ln in">
            <button
              type="button"
              class="row"
              class:on={active === row.name}
              aria-pressed={active === row.name}
              onclick={() => active = row.name}
              onmouseenter={() => active = row.name}
              onfocus={() => active = row.name}
            ><span class="a">{row.name}</span>.enable = <span class="v">true</span>;</button>
          </div>
        {/if}
      {/each}
      <div class="ln">&#125;;</div>
    </div>

    <div class="shell">
      <span class="prompt" aria-hidden="true">$</span> deploy .#&lt;host&gt;
      <span class="c"># a change is a commit, a redeploy is this</span>
    </div>
  </div>

  <aside class="note" aria-live="polite">
    <span class="label">{current.name}</span>
    <p>{current.note}</p>
  </aside>
</figure>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .hc-fleet {
    margin: var(--space-lg) 0 var(--space-xl);
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: var(--space-lg);
    align-items: center;
    font-size: 0.85rem;
  }

  .file {
    border: 1px solid var(--hc-line);
    background: var(--hc-panel);
  }

  .tab {
    display: flex;
    align-items: center;
    gap: var(--space-2xs);
    padding: 0.5rem 0.9rem;
    border-bottom: 1px solid var(--hc-line);
    color: var(--color-text);
    opacity: 0.85;

    .dot {
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 50%;
      background: var(--color-link);
    }
  }

  .code,
  .shell {
    font-family: var(--font-mono);
  }

  .code {
    padding: var(--space-sm) var(--space-md);
    line-height: 1.75;
    color: var(--color-text);
    overflow-x: auto;
  }

  .ln {
    white-space: nowrap;

    &.in {
      padding-left: 2ch;
    }

    &.gap {
      height: 0.6rem;
    }
  }

  .row {
    padding: 0 0.3rem;
    margin-left: -0.3rem;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
    text-align: left;

    &.on {
      background: color-mix(in srgb, var(--color-link) 16%, transparent);
      box-shadow: inset 2px 0 0 var(--color-link);
    }

    &:focus-visible {
      outline: 1px solid var(--color-link);
    }
  }

  .k,
  .a {
    color: var(--color-primary);
  }

  .v {
    color: var(--color-link);
  }

  .c {
    opacity: 0.6;
  }

  .shell {
    padding: 0.6rem var(--space-md);
    border-top: 1px solid var(--hc-line);
    color: var(--color-primary);

    .prompt {
      color: var(--color-link);
    }

    .c {
      margin-left: var(--space-2xs);
    }
  }

  .note {
    padding-left: var(--space-md);
    border-left: 2px solid var(--color-link);

    .label {
      color: var(--color-link);
    }

    p {
      margin: var(--space-2xs) 0 0;
      font-size: 1.05rem;
      line-height: 1.5;
      text-align: start;
      color: var(--color-primary);
    }
  }

  @media (max-width: vars.$breakpoint-lg) {
    .hc-fleet {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-sm);
    }

    .note {
      order: -1;
      min-height: 5.5rem;
    }
  }

  @media (max-width: vars.$breakpoint-sm) {
    .shell .c {
      display: block;
      margin-left: 0;
    }
  }
</style>
