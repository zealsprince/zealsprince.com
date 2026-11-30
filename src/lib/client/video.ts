/**
 * Svelte action: `<video preload="none" use:playWhenNear>`. The video only
 * starts fetching once it is near the viewport. With `autoplay` in the markup
 * the browser pulls the whole file on page load, however far down it sits.
 */
export function playWhenNear(node: HTMLVideoElement) {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting))
      return

    node.preload = 'auto'
    node.play().catch(() => {})
    observer.disconnect()
  }, { rootMargin: '200px 0px' })

  observer.observe(node)

  return { destroy: () => observer.disconnect() }
}
