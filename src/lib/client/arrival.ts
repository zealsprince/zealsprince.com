// The layout fades one page out before it fades the next one in. A stage
// that starts its opening the moment it mounts plays the start of it behind
// that fade, where nobody sees it, so stages wait on `arrived` first.

let arriving: Promise<void> = Promise.resolve()
let land: (() => void) | undefined

// If the leaving page never reports that it has gone, the arriving one
// still opens
const GIVE_UP = 1500

/** The layout calls this as a navigation to another page begins */
export function leaving() {
  land?.()

  arriving = new Promise((resolve) => {
    land = resolve
    setTimeout(resolve, GIVE_UP)
  })
}

/** The layout calls this once the old page is gone and the new one starts to show */
export function landed() {
  land?.()
  land = undefined
}

/** Resolves when the page is on screen. Already resolved on a first load. */
export function arrived(): Promise<void> {
  return arriving
}
