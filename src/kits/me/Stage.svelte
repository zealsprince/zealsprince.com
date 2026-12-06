<script lang="ts">
  import type { StageProps } from '$/lib/kits'
  import { theme } from '$/lib/client/theme.svelte'
  import { SCENE_TEXTURES } from '$/scenes/zealsprince/dials'
  import { buildOffThread } from '$/scenes/zealsprince/prebuild'
  import { onMount } from 'svelte'
  import { accent, EARLY_ACCENT, pickAccent } from './accent.svelte'
  import { drag, DRAG, frame, nudge, turn, view } from './crystal.svelte'

  // The crystal itself lives in SceneZealsprince, behind the page. This layer
  // only catches the pointer and the keys and hands them down.
  const { frontmatter }: StageProps = $props()

  // How far you have turned it, for the slider role. The idle spin is left
  // out, it is not something you did.
  let turned = $state(0)
  const degrees = $derived(Math.round((((turned * 180) / Math.PI) % 360 + 360) % 360))

  const STEP = 0.25

  let layer: HTMLElement | undefined = $state()
  let last: { x: number, y: number } | null = null

  // The visit's colour becomes the page's highlight. It goes on <main>, over
  // the palette's own link colour, and comes off again when you leave.
  $effect(() => {
    const page = layer?.closest('main')
    if (!page)
      return

    page.style.setProperty('--color-link', theme.current === 'dark' ? accent.dark : accent.light)

    return () => page.style.removeProperty('--color-link')
  })

  onMount(() => {
    pickAccent()
    frame.element = layer!

    // The scene builds its geometry in a worker and would only ask for it
    // once three.js is in and its canvas is up. Asked for here it builds
    // through all of that. A failure is the scene's to handle.
    buildOffThread().catch(() => {})

    // Half a viewport of slack either side, so the crystal is already drawing
    // when it comes back into view
    const observer = new IntersectionObserver(([entry]) => {
      view.visible = entry.isIntersecting
    }, { rootMargin: '50% 0px' })

    observer.observe(layer!)

    return () => {
      observer.disconnect()
      frame.element = null
      view.visible = true
      turn.held = false
    }
  })

  function grab(event: PointerEvent) {
    if (event.button !== 0)
      return

    const node = event.currentTarget as HTMLElement
    node.setPointerCapture(event.pointerId)

    last = { x: event.clientX, y: event.clientY }
    turn.held = true
  }

  function move(event: PointerEvent) {
    if (!last)
      return

    drag(event.clientX - last.x, event.clientY - last.y)
    turned += (event.clientX - last.x) * DRAG
    last = { x: event.clientX, y: event.clientY }
  }

  function release() {
    last = null
    turn.held = false
  }

  function key(event: KeyboardEvent) {
    switch (event.key) {
      case 'ArrowLeft':
        nudge(-STEP, 0)
        turned -= STEP
        break

      case 'ArrowRight':
        nudge(STEP, 0)
        turned += STEP
        break

      case 'ArrowUp':
        nudge(0, -STEP)
        break

      case 'ArrowDown':
        nudge(0, STEP)
        break

      default:
        return
    }

    event.preventDefault()
  }
</script>

<!-- The scene only asks for its textures once it mounts, well after the
     page has loaded. Asked for here they come in alongside the script. The
     crossorigin has to match three's loader, or each one downloads twice. -->
<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- the kit's own script -->
  {@html EARLY_ACCENT}

  {#each SCENE_TEXTURES as href (href)}
    <link rel="preload" as="image" type="image/webp" {href} crossorigin="anonymous" />
  {/each}

  <!-- The still the canvas fades up on, so it is there for the first paint.
       A media query can't see the theme the page picked, only the system's,
       which is the theme unless the visitor chose the other one. Then the
       stylesheet asks for theirs a moment later. -->
  {#each ['dark', 'light'] as mode (mode)}
    <link rel="preload" as="image" type="image/webp" href="/img/me/still-{mode}-tall.webp" media="(orientation: portrait) and (prefers-color-scheme: {mode})" />
    <link rel="preload" as="image" type="image/webp" href="/img/me/still-{mode}-wide.webp" media="(orientation: landscape) and (prefers-color-scheme: {mode})" />
  {/each}

  <!-- The dither laid over the still -->
  <link rel="preload" as="image" type="image/svg+xml" href="/img/me/dither-tile.svg" />
</svelte:head>

<div
  bind:this={layer}
  class="stage-me"
  role="slider"
  tabindex="0"
  aria-label={`${frontmatter.heading ?? 'zealsprince'}, a glass crystal with flowers growing through it. Drag or use the arrow keys to turn it.`}
  aria-orientation="horizontal"
  aria-valuemin={0}
  aria-valuemax={359}
  aria-valuenow={degrees}
  aria-valuetext={`Turned ${degrees} degrees`}
  onpointerdown={grab}
  onpointermove={move}
  onpointerup={release}
  onpointercancel={release}
  onkeydown={key}
></div>

<style lang="scss">
  .stage-me {
    width: 100%;
    max-width: 100%;
    height: var(--stage-height);
    max-height: var(--stage-height);
    cursor: grab;

    // A vertical swipe on a phone still scrolls the page, sideways turns it
    touch-action: pan-y;

    // A press on a focusable box leaves a collapsed selection at its top
    // left corner, which can show there as a stray caret
    -webkit-user-select: none;
    user-select: none;

    &:active {
      cursor: grabbing;
    }

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: -2px;
    }
  }
</style>
