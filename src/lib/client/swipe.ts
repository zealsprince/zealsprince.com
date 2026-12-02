// Swiping sideways on a touch screen. The element follows the finger, and a
// drag far or fast enough counts as a swipe; anything less springs back.
// Vertical drags are left to the page, so it still scrolls past.

interface Options {
  /** 1 for the next one, the finger moving left, and -1 for the one before */
  onswipe: (direction: 1 | -1) => void
  /** Off while the element should be left to the browser, a picture that pans for one */
  enabled?: boolean
}

// Past either of these, measured in pixels and pixels a millisecond, a drag
// is a swipe
const DISTANCE = 60
const FLICK = 0.45

/** Svelte action: `<figure use:swipe={{ onswipe }}>` */
export function swipe(node: HTMLElement, options: Options) {
  let current = options
  let start: { x: number, y: number, at: number, id: number } | null = null
  let dx = 0

  // Decided once the finger has moved a little, and kept for the drag
  let sideways: boolean | null = null

  // Set by a swipe, so the click its release can fire doesn't press a
  // button. Only for a moment: a keyboard press later is still a press.
  let swiped = false
  let forget = 0

  // Without pan-y the browser claims every touch for scrolling and the
  // element never sees a sideways move
  function claim() {
    node.style.touchAction = current.enabled === false ? '' : 'pan-y pinch-zoom'
  }

  function place(x: number, settle: boolean) {
    node.style.transition = settle ? 'transform 0.25s ease' : 'none'
    node.style.transform = x ? `translateX(${x}px)` : ''
  }

  function down(event: PointerEvent) {
    if (event.pointerType === 'mouse' || current.enabled === false)
      return

    start = { x: event.clientX, y: event.clientY, at: performance.now(), id: event.pointerId }
    dx = 0
    sideways = null
    swiped = false
  }

  function move(event: PointerEvent) {
    if (!start || event.pointerId !== start.id)
      return

    const mx = event.clientX - start.x
    const my = event.clientY - start.y

    if (sideways === null && Math.hypot(mx, my) > 8)
      sideways = Math.abs(mx) > Math.abs(my)

    if (!sideways)
      return

    dx = mx
    place(dx, false)
  }

  function up(event: PointerEvent) {
    if (!start || event.pointerId !== start.id)
      return

    const speed = Math.abs(dx) / Math.max(1, performance.now() - start.at)
    const far = Math.abs(dx) > DISTANCE || (Math.abs(dx) > 20 && speed > FLICK)

    start = null

    if (sideways && far) {
      swiped = true
      clearTimeout(forget)
      forget = window.setTimeout(() => (swiped = false), 400)
      place(0, false)
      current.onswipe(dx < 0 ? 1 : -1)

      return
    }

    place(0, true)
  }

  // The browser took the touch for a scroll after all
  function cancel() {
    start = null
    place(0, true)
  }

  function click(event: MouseEvent) {
    if (!swiped)
      return

    swiped = false
    event.preventDefault()
    event.stopPropagation()
  }

  claim()
  node.addEventListener('pointerdown', down)
  node.addEventListener('pointermove', move)
  node.addEventListener('pointerup', up)
  node.addEventListener('pointercancel', cancel)
  node.addEventListener('click', click, true)

  return {
    update(next: Options) {
      current = next
      claim()
    },
    destroy() {
      clearTimeout(forget)
      node.removeEventListener('pointerdown', down)
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerup', up)
      node.removeEventListener('pointercancel', cancel)
      node.removeEventListener('click', click, true)
    },
  }
}
