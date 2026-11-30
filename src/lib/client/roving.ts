import { clamp } from '$/lib/client/math'

interface Rove {
  /** The tab selected now */
  index: number
  count: number
  /** Past either end it comes round to the other, instead of stopping */
  wrap?: boolean
  select: (index: number) => void
}

/**
 * Arrow keys, Home and End for a row of `role=tab` buttons. Bind it as the
 * tablist's `onkeydown`: selection follows the key and focus follows the
 * selection. Any other key is left alone.
 */
export function rove(event: KeyboardEvent, { index, count, wrap = true, select }: Rove) {
  const moves: Record<string, number> = {
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    Home: 0,
    End: count - 1,
  }

  if (!(event.key in moves))
    return

  event.preventDefault()

  const target = moves[event.key]
  const next = wrap ? (target + count) % count : clamp(target, 0, count - 1)

  select(next)

  const list = event.currentTarget as HTMLElement

  queueMicrotask(() => list.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus())
}
