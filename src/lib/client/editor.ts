import { browser } from '$app/environment'

// Studio is a mouse and keyboard tool and its panes need the room, so phones
// and touch-only devices never get the editor. 600px is $breakpoint-md.
const NO_EDITOR = '(max-width: 600px), (hover: none) and (pointer: coarse)'

export function editorAvailable() {
  return browser && !window.matchMedia(NO_EDITOR).matches
}

/** Whether this page load asked for the scene editor with `?editor=true` */
export function editorRequested(url?: URL) {
  if (!editorAvailable())
    return false

  return (url ?? new URL(window.location.href)).searchParams.get('editor') === 'true'
}
