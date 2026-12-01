<script lang="ts">
  import type { StageProps } from '$/lib/kits'
  import { theme } from '$/lib/client/theme.svelte'
  import { onMount } from 'svelte'
  import { accent, pickAccent } from './accent.svelte'
  import { drag, DRAG, frame, nudge, turn, view } from './crystal.svelte'

  // The crystal itself lives in SceneZealsprince, behind the page. This layer
  // only catches the pointer and the keys and hands them down.
  const { frontmatter }: StageProps = $props()

  // How far you have turned it, for the slider role. The idle spin is left
  // out, it is not something you did.
  let turned = $state(0)
  const degrees = $derived(Math.round((((turned * 180) / Math.PI) % 360 + 360) % 360))

  const STEP = 0.25

  // How many section breaks the page's surface has a bite ready for
  const BREAKS = 3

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

    // Half a viewport of slack either side, so the crystal is already drawing
    // when it comes back into view
    const observer = new IntersectionObserver(([entry]) => {
      view.visible = entry.isIntersecting
    }, { rootMargin: '50% 0px' })

    observer.observe(layer!)

    // Where the article's sections part, for the bites the page's surface
    // has taken out of it there (kit.scss): halfway between one wide block
    // and the next, and between the last and the footer. From layout offsets,
    // which the blocks' reveal slide doesn't move.
    const page = layer!.closest('main')
    const content = page?.querySelector<HTMLElement>('.content')

    const topIn = (node: HTMLElement) => {
      let top = 0

      for (let at: HTMLElement | null = node; at && at !== content; at = at.offsetParent as HTMLElement | null)
        top += at.offsetTop

      return top
    }

    const measure = () => {
      if (!page || !content)
        return

      const blocks = [...content.querySelectorAll<HTMLElement>('.content-blocks > [data-width], footer')]

      for (let i = 1; i <= BREAKS; i++) {
        const above = blocks[i - 1]
        const below = blocks[i]

        if (above && below)
          page.style.setProperty(`--break-${i}`, `${Math.round((topIn(above) + above.offsetHeight + topIn(below)) / 2)}px`)
        else
          page.style.removeProperty(`--break-${i}`)
      }
    }

    const sizes = new ResizeObserver(measure)

    if (content)
      sizes.observe(content)

    return () => {
      sizes.disconnect()

      for (let i = 1; i <= BREAKS; i++)
        page?.style.removeProperty(`--break-${i}`)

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
