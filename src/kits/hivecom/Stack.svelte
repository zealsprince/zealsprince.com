<script lang="ts">
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { reveal } from '$/lib/client/reveal'
  import { onMount } from 'svelte'

  // ── The map ──
  // Boxes are centred on x, y in a 1100 x 470 drawing. Names and the jobs
  // they do come from hivecom.net's README_ARCHITECTURE, README_CHAT,
  // README_CRON and the deploy workflow.
  const NODES = {
    browser: { x: 95, y: 240, w: 140, label: 'Browser', sub: 'you, on hivecom.net' },
    site: { x: 340, y: 70, w: 170, label: 'GitHub Pages', sub: 'Nuxt 4, prerendered' },
    actions: { x: 570, y: 70, w: 170, label: 'GitHub Actions', sub: 'on push, every 3 days' },
    auth: { x: 340, y: 240, w: 170, label: 'Auth', sub: 'JWT, role claims' },
    db: { x: 570, y: 240, w: 170, label: 'Postgres', sub: 'triggers, pg_cron, PGMQ' },
    edge: { x: 800, y: 240, w: 170, label: 'Edge functions', sub: 'Deno' },
    ergo: { x: 340, y: 410, w: 170, label: 'Ergo', sub: 'IRC over WebSocket' },
    bridge: { x: 570, y: 410, w: 170, label: 'Auth bridge', sub: 'checks the JWT' },
    gcal: { x: 1010, y: 160, w: 130, label: 'Google Calendar', sub: '' },
    discord: { x: 1010, y: 240, w: 130, label: 'Discord', sub: '' },
    steam: { x: 1010, y: 320, w: 130, label: 'Steam', sub: '' },
  } as const

  type NodeKey = keyof typeof NODES

  const H = 58
  const DRAWING_WIDTH = 1100

  // Curved where a straight line would run through another box
  const EDGES: Record<string, { d: string }> = {
    'browser-site': { d: 'M95,211 Q100,70 255,70' },
    'browser-auth': { d: 'M165,240 L255,240' },
    'browser-db': { d: 'M150,215 Q340,120 500,215' },
    'browser-ergo': { d: 'M95,269 Q100,410 255,410' },
    'actions-site': { d: 'M485,70 L425,70' },
    'auth-db': { d: 'M425,240 L485,240' },
    'db-loop': { d: 'M545,211 C535,160 605,160 595,211' },
    'db-edge': { d: 'M655,240 L715,240' },
    'edge-gcal': { d: 'M885,225 L945,165' },
    'edge-discord': { d: 'M885,240 L945,240' },
    'edge-steam': { d: 'M885,255 L945,315' },
    'ergo-bridge': { d: 'M425,410 L485,410' },
    'bridge-auth': { d: 'M540,381 L370,269' },
  }

  interface Step {
    edges: string[]
    nodes: NodeKey[]
    text: string
  }

  interface Flow {
    id: string
    name: string
    steps: Step[]
  }

  const FLOWS: Flow[] = [
    {
      id: 'chat',
      name: 'Sign in and chat',
      steps: [
        { edges: ['browser-auth', 'auth-db'], nodes: ['browser', 'auth', 'db'], text: 'You sign in. An auth hook reads your roles from Postgres and writes them into the session token as custom claims, so the front end reads permissions from the token instead of asking the database on every request.' },
        { edges: ['browser-ergo'], nodes: ['browser', 'ergo'], text: 'The chat opens a WebSocket to Ergo and sends SASL PLAIN, with that same JWT as the password. Guests send SASL ANONYMOUS instead.' },
        { edges: ['ergo-bridge'], nodes: ['ergo', 'bridge'], text: 'Ergo hands the credentials to the auth bridge through its auth-script hook.' },
        { edges: ['bridge-auth'], nodes: ['bridge', 'auth'], text: 'The bridge verifies the token against Supabase\'s published keys and gives Ergo the account name. One login, no NickServ.' },
      ],
    },
    {
      id: 'event',
      name: 'Create an event',
      steps: [
        { edges: ['browser-db'], nodes: ['browser', 'db'], text: 'An event is a row in Postgres.' },
        { edges: ['db-loop'], nodes: ['db'], text: 'An AFTER INSERT trigger gives it a linked discussion, synced with the event in both directions from then on.' },
        { edges: ['db-edge'], nodes: ['db', 'edge'], text: 'More triggers call edge functions through net.http_post, so the insert never waits on anyone else\'s API.' },
        { edges: ['edge-gcal', 'edge-discord'], nodes: ['edge', 'gcal', 'discord'], text: 'One mirrors it to Google Calendar, the other to a Discord scheduled event. Updates and deletes take the same road.' },
      ],
    },
    {
      id: 'steam',
      name: 'Steam presence',
      steps: [
        { edges: ['db-loop'], nodes: ['db'], text: 'Every five minutes pg_cron puts one message on a PGMQ queue for each member who opted in to rich presence.' },
        { edges: ['db-loop'], nodes: ['db'], text: 'Every minute a dispatcher reads the queue depth and works out how many workers the backlog needs.' },
        { edges: ['db-edge'], nodes: ['db', 'edge'], text: 'It fires that many worker-sync-steam edge functions at once.' },
        { edges: ['edge-steam'], nodes: ['edge', 'steam'], text: 'Each worker takes a batch of profiles, fetches their presence from Steam and stores it.' },
      ],
    },
    {
      id: 'deploy',
      name: 'Ship the site',
      steps: [
        { edges: ['actions-site'], nodes: ['actions', 'site'], text: 'A push to main lints and typechecks, pushes the migrations, deploys the edge functions and builds the site. A schedule reruns it every third day so new content gets its static pages.' },
        { edges: ['browser-site'], nodes: ['browser', 'site'], text: 'GitHub Pages serves the result. Everything live, from the forum to the events, comes straight from Supabase in the browser.' },
      ],
    },
  ]

  let flowIndex = $state(0)
  let stepIndex = $state(0)
  let touched = false

  const flow = $derived(FLOWS[flowIndex])
  const step = $derived(flow.steps[stepIndex])
  const hotEdges = $derived(new Set(step.edges))
  const hotNodes = $derived(new Set<string>(step.nodes))

  function pickFlow(index: number) {
    touched = true
    flowIndex = index
    stepIndex = 0
  }

  function pickStep(index: number) {
    touched = true
    stepIndex = index
  }

  let root: HTMLElement | undefined = $state()
  let map: HTMLElement | undefined = $state()

  // On a phone the drawing is wider than its box and scrolls sideways. It
  // follows the step, so the boxes being talked about are the ones in view.
  $effect(() => {
    const keys = step.nodes

    if (!map || map.scrollWidth <= map.clientWidth)
      return

    const centre = keys.reduce((sum, key) => sum + NODES[key].x, 0) / keys.length
    const left = (centre / DRAWING_WIDTH) * map.scrollWidth - map.clientWidth / 2

    map.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  })

  // Walks the flows on its own while in view, until someone takes over
  onMount(() => {
    if (!root || prefersReducedMotion())
      return

    let timer = 0

    const tick = () => {
      if (touched)
        return

      if (stepIndex < flow.steps.length - 1) {
        stepIndex++
      }
      else {
        flowIndex = (flowIndex + 1) % FLOWS.length
        stepIndex = 0
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      clearInterval(timer)

      if (entry.isIntersecting && !touched)
        timer = window.setInterval(tick, 3600)
    }, { threshold: 0.4 })

    observer.observe(root)

    return () => {
      clearInterval(timer)
      observer.disconnect()
    }
  })
</script>

<figure class="hc-stack" data-width="wide" bind:this={root} use:reveal>
  <div class="flows" role="group" aria-label="Pick a flow">
    {#each FLOWS as item, index (item.id)}
      <button type="button" class:on={index === flowIndex} aria-pressed={index === flowIndex} onclick={() => pickFlow(index)}>
        {item.name}
      </button>
    {/each}
  </div>

  <div class="map" bind:this={map}>
    <svg viewBox="0 0 {DRAWING_WIDTH} 470" role="img" aria-label="hivecom.net architecture: the browser, GitHub Pages and Actions, Supabase auth, Postgres and edge functions, the Ergo IRC server and its auth bridge, and Google Calendar, Discord and Steam">
      <defs>
        <marker id="hc-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L8,4 L0,8 z" />
        </marker>
      </defs>

      <rect class="group" x="235" y="160" width="650" height="160" />
      <text class="group-label" x="247" y="180">Supabase</text>

      {#each Object.entries(EDGES) as [key, edge] (key)}
        <path class="edge" class:hot={hotEdges.has(key)} d={edge.d} marker-end={hotEdges.has(key) ? 'url(#hc-arrow)' : undefined} />
      {/each}

      {#each Object.entries(NODES) as [key, node] (key)}
        <g class="node" class:hot={hotNodes.has(key)} transform="translate({node.x - node.w / 2}, {node.y - H / 2})">
          <rect width={node.w} height={H} />
          <text class="label" x={node.w / 2} y={node.sub ? 25 : 34}>{node.label}</text>
          {#if node.sub}
            <text class="sub" x={node.w / 2} y="43">{node.sub}</text>
          {/if}
        </g>
      {/each}
    </svg>
  </div>

  <ol class="steps">
    {#each flow.steps as item, index (index)}
      <li class:on={index === stepIndex}>
        <button type="button" aria-current={index === stepIndex ? 'step' : undefined} onclick={() => pickStep(index)}>
          <span class="n">{String(index + 1).padStart(2, '0')}</span>
          <span>{item.text}</span>
        </button>
      </li>
    {/each}
  </ol>
</figure>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .hc-stack {
    margin: var(--space-lg) 0 var(--space-xl);
  }

  .flows {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin-bottom: var(--space-sm);

    // Two even columns on a phone, where four buttons of four widths wrap
    // into a ragged block
    @media (max-width: vars.$breakpoint-md) {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }

    button {
      padding: 0.4rem 0.8rem;
      border: 1px solid var(--hc-line);
      background: none;
      color: var(--color-text);
      font-family: var(--font-family);
      font-size: 0.8rem;
      cursor: pointer;

      &:hover {
        border-color: var(--color-link);
      }

      &.on {
        background: var(--color-link);
        border-color: var(--color-link);
        color: var(--hc-on-accent);
      }

      &:focus-visible {
        outline: 2px solid var(--color-link);
        outline-offset: 2px;
      }
    }
  }

  // The drawing keeps a legible size on a phone and scrolls inside its own box
  .map {
    overflow-x: auto;
    border: 1px solid var(--hc-line);
    background: var(--hc-panel);

    svg {
      display: block;
      width: 100%;
      min-width: 720px;
      height: auto;
    }
  }

  .group {
    fill: color-mix(in srgb, var(--color-link) 4%, transparent);
    stroke: var(--hc-line);
    stroke-dasharray: 4 4;
  }

  .group-label {
    fill: var(--color-link);
    font-family: var(--font-family);
    font-size: 13px;
  }

  .edge {
    fill: none;
    stroke: var(--hc-line);
    stroke-width: 1.5;
    transition: stroke 0.25s ease;

    &.hot {
      stroke: var(--color-link);
      stroke-width: 2;
      stroke-dasharray: 6 5;
      animation: march 0.6s linear infinite;
    }
  }

  marker path {
    fill: var(--color-link);
  }

  @keyframes march {
    to {
      stroke-dashoffset: -11;
    }
  }

  .node {
    rect {
      fill: var(--color-background);
      stroke: var(--hc-line);
      stroke-width: 1.5;
      transition:
        stroke 0.25s ease,
        fill 0.25s ease;
    }

    text {
      text-anchor: middle;
      fill: var(--color-text);
    }

    .label {
      font-family: var(--font-family);
      font-size: 15px;
      font-weight: 600;
    }

    .sub {
      font-family: var(--font-family);
      font-size: 11px;
      opacity: 0.7;
    }

    &.hot {
      rect {
        stroke: var(--color-link);
        fill: color-mix(in srgb, var(--color-link) 12%, var(--color-background));
      }

      .label {
        fill: var(--color-primary);
      }
    }
  }

  .steps {
    margin: var(--space-md) 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
    gap: var(--space-sm);

    li {
      margin: 0;
    }

    button {
      display: flex;
      gap: var(--space-xs);
      width: 100%;
      height: 100%;
      padding: var(--space-xs) 0 0;
      border: none;
      border-top: 2px solid var(--hc-line);
      background: none;
      color: var(--color-text);
      font: inherit;
      font-size: 0.9rem;
      line-height: 1.5;
      text-align: left;
      cursor: pointer;
      opacity: 0.7;
      transition:
        opacity 0.2s ease,
        border-color 0.2s ease;

      &:hover {
        opacity: 1;
      }

      &:focus-visible {
        outline: 2px solid var(--color-link);
        outline-offset: 2px;
      }
    }

    .n {
      font-family: var(--font-family);
      font-variant-numeric: tabular-nums;
      color: var(--color-link);
    }

    li.on button {
      opacity: 1;
      border-top-color: var(--color-link);
      color: var(--color-primary);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .edge.hot {
      animation: none;
    }
  }
</style>
