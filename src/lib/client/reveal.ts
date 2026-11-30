// Fades a block up once it scrolls into view. app.html only stamps `reveal`
// on <html> when the visitor allows motion; without it this is a no-op and the
// block simply shows.

let observer: IntersectionObserver | undefined

function getObserver() {
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting)
        continue

      entry.target.classList.add('revealed')
      observer?.unobserve(entry.target)
    }
  }, { rootMargin: '0px 0px -10% 0px' })

  return observer
}

/** Svelte action: `<section use:reveal>` */
export function reveal(node: HTMLElement) {
  if (!document.documentElement.classList.contains('reveal'))
    return

  node.classList.add('revealable')
  getObserver().observe(node)

  return {
    destroy: () => observer?.unobserve(node),
  }
}
