<script lang="ts">
  import { reveal } from '$/lib/client/reveal'
  import { onMount } from 'svelte'

  // Orbit's own pieces, from orbit-spec's README and glossary. Built is what
  // Orbit writes, adopted is stock software it leans on.
  const BODIES = [
    {
      id: 'client',
      name: 'Clients',
      speaks: 'the only part that knows all of them',
      built: true,
      text: 'Vue 3 on the web, Tauri on desktop and mobile, and an embedded client for other sites. Where the product lives.',
    },
    {
      id: 'uplink',
      name: 'Uplink',
      speaks: 'IRC',
      built: false,
      radius: 112,
      period: 46,
      start: 200,
      text: 'Any stock IRCv3 server, with Ergo as the reference and no patches. Text, history, presence and signalling all flow through it.',
    },
    {
      id: 'transponder',
      name: 'Transponder',
      speaks: 'OIDC',
      built: false,
      radius: 168,
      period: 64,
      start: 320,
      text: 'Any OIDC provider: Keycloak, Authentik, Supabase. Every component checks its tokens against the published keys. On Hivecom it is Supabase, with the auth bridge in front of Ergo.',
    },
    {
      id: 'satellite',
      name: 'Satellite',
      speaks: 'WebRTC',
      built: true,
      radius: 224,
      period: 84,
      start: 70,
      text: 'Voice, video and screen sharing on LiveKit. It knows nothing about IRC, and a 1:1 call can run peer to peer with no server at all.',
    },
    {
      id: 'depot',
      name: 'Depot',
      speaks: 'HTTP',
      built: true,
      radius: 280,
      period: 110,
      start: 150,
      text: 'A thin gateway over S3-compatible storage or local disk that handles auth, quotas and policy so a raw bucket doesn\'t have to. The Go prototype already runs on Hivecom.',
    },
  ] as const

  type BodyId = (typeof BODIES)[number]['id']

  let active: BodyId = $state('uplink')
  let elapsed = $state(0)
  let figure: HTMLElement | undefined = $state()

  const current = $derived(BODIES.find(body => body.id === active)!)
  const orbiting = BODIES.filter(body => 'radius' in body)

  // Rotate out, translate along the orbit, rotate back, so the labels stay level
  function place(body: (typeof orbiting)[number]) {
    const angle = body.start + (360 * elapsed) / body.period

    return `rotate(${angle}) translate(${body.radius} 0) rotate(${-angle})`
  }

  onMount(() => {
    if (!figure || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return

    let frame = 0
    let last = 0
    let inView = false

    const loop = (now: number) => {
      elapsed += Math.min(0.05, (now - last) / 1000)
      last = now
      frame = requestAnimationFrame(loop)
    }

    const update = () => {
      cancelAnimationFrame(frame)
      frame = 0

      if (inView && !document.hidden) {
        last = performance.now()
        frame = requestAnimationFrame(loop)
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      update()
    })

    observer.observe(figure)
    document.addEventListener('visibilitychange', update)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  })
</script>

<figure class="hc-orbit" data-width="wide" bind:this={figure} use:reveal>
  <div class="system">
    <svg viewBox="-320 -320 640 640" role="img" aria-label="Orbit: the clients at the centre, with Uplink, Transponder, Satellite and Depot circling them">
      <defs>
        <linearGradient id="hc-orbit-gradient" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" class="stop-a" />
          <stop offset="1" class="stop-b" />
        </linearGradient>
      </defs>

      {#each orbiting as body (body.id)}
        <circle class="path" class:on={active === body.id} r={body.radius} />
      {/each}

      <!-- The Orbit mark itself, centred, standing in for the clients -->
      <g
        class="mark"
        class:on={active === 'client'}
        transform="translate(-60 -64) scale(0.78)"
        role="presentation"
        onmouseenter={() => active = 'client'}
      >
        <path fill-rule="evenodd" clip-rule="evenodd" d="M88.5126 4.70237C85.0744 4.23918 81.5651 4 78 4C34.9218 4 0 38.9218 0 82C0 125.078 34.9218 160 78 160C121.078 160 156 125.078 156 82C156 78.4349 155.761 74.9256 155.298 71.4874C151.789 73.9179 147.94 75.8926 143.837 77.326C143.945 78.8699 144 80.4286 144 82C144 118.451 114.451 148 78 148C41.5492 148 12 118.451 12 82C12 45.5492 41.5492 16 78 16C79.5714 16 81.1301 16.0549 82.674 16.1629C84.1074 12.0602 86.0821 8.21147 88.5126 4.70237Z" />
        <circle cx="128" cy="32" r="32" />
      </g>

      {#each orbiting as body (body.id)}
        <g
          class="body"
          class:on={active === body.id}
          class:built={body.built}
          transform={place(body)}
          role="presentation"
          onmouseenter={() => active = body.id}
        >
          <circle r={body.built ? 15 : 13} />
          <text y="-26">{body.name}</text>
        </g>
      {/each}
    </svg>
  </div>

  <div class="panel">
    <ul class="legend">
      {#each BODIES as body (body.id)}
        <li>
          <button type="button" class:on={active === body.id} aria-pressed={active === body.id} onclick={() => active = body.id} onfocus={() => active = body.id}>
            <span class="swatch" class:built={body.built} aria-hidden="true"></span>
            {body.name}
            <span class="kind">{body.built ? 'built' : 'adopted'}</span>
          </button>
        </li>
      {/each}
    </ul>

    <div class="detail" aria-live="polite">
      <span class="speaks">{current.id === 'client' ? current.speaks : `the client speaks ${current.speaks}`}</span>
      <h3>{current.name}</h3>
      <p>{current.text}</p>
    </div>
  </div>
</figure>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .hc-orbit {
    --orbit-a: #93efd8;
    --orbit-b: #fc8dc7;
    --orbit-ink: #93efd8;

    margin: var(--space-lg) 0 var(--space-xl);
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--space-xl);
    align-items: center;
  }

  :global(:root.light) .hc-orbit {
    --orbit-a: #2a9d84;
    --orbit-b: #d0558f;
    --orbit-ink: #18695a;
  }

  .system svg {
    display: block;
    width: 100%;
    max-width: 34rem;
    margin-inline: auto;
    overflow: visible;
  }

  .stop-a {
    stop-color: var(--orbit-a);
  }

  .stop-b {
    stop-color: var(--orbit-b);
  }

  .path {
    fill: none;
    stroke: color-mix(in srgb, var(--color-text) 18%, transparent);
    stroke-width: 1;
    transition: stroke 0.3s ease;

    &.on {
      stroke: var(--orbit-ink);
      stroke-dasharray: 3 5;
    }
  }

  .mark {
    fill: url(#hc-orbit-gradient);
    transition: filter 0.3s ease;

    &.on {
      filter: drop-shadow(0 0 14px color-mix(in srgb, var(--orbit-b) 60%, transparent));
    }
  }

  // ── Bodies ──
  .body {
    cursor: default;

    circle {
      fill: var(--color-background);
      stroke: url(#hc-orbit-gradient);
      stroke-width: 2.5;
      transition: r 0.3s ease;
    }

    &.built circle {
      fill: url(#hc-orbit-gradient);
    }

    text {
      fill: var(--color-text);
      font-family: var(--font-family);
      font-size: 15px;
      text-anchor: middle;
    }

    &.on {
      circle {
        r: 19;
      }

      text {
        fill: var(--color-primary);
        font-weight: 700;
      }
    }
  }

  // ── Panel ──
  .legend {
    margin: 0 0 var(--space-md);
    padding: 0;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;

    li {
      margin: 0;
    }

    button {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.35rem 0.7rem;
      border: 1px solid var(--hc-line);
      border-radius: 999px;
      background: none;
      color: var(--color-text);
      font-family: var(--font-family);
      font-size: 0.78rem;
      cursor: pointer;

      &.on {
        border-color: var(--orbit-ink);
        color: var(--color-primary);
      }

      &:focus-visible {
        outline: 2px solid var(--orbit-ink);
        outline-offset: 2px;
      }
    }

    .swatch {
      width: 0.7rem;
      height: 0.7rem;
      border-radius: 50%;
      border: 2px solid var(--orbit-b);

      &.built {
        border: none;
        background: linear-gradient(45deg, var(--orbit-b), var(--orbit-a));
      }
    }

    .kind {
      opacity: 0.65;
    }
  }

  .detail {
    min-height: 11rem;
    padding-left: var(--space-md);
    border-left: 2px solid;
    border-image: linear-gradient(var(--orbit-a), var(--orbit-b)) 1;

    .speaks {
      display: block;
      margin-bottom: 0.2rem;
      font-family: var(--font-family);
      font-size: 0.78rem;
      color: var(--orbit-ink);
    }

    h3 {
      font-size: 1.6rem;
    }

    p {
      margin: var(--space-2xs) 0 0;
      font-size: 1rem;
      line-height: 1.6;
      text-align: start;
    }
  }

  @media (max-width: vars.$breakpoint-lg) {
    .hc-orbit {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-md);
    }

    .system svg {
      max-width: 24rem;
    }
  }
</style>
