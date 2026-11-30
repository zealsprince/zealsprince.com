// Natural sizes of the vendored art, so every frame reserves its box before
// the image arrives. Anything not listed is a square cover.
const SIZES: Record<string, [number, number]> = {
  '/img/me/lethal-company-art.webp': [1024, 576],
  '/img/me/hero.webp': [670, 1192],
  '/img/me/villain.webp': [670, 1192],
}

export function sizeOf(src: string): [number, number] {
  return SIZES[src] ?? [1024, 1024]
}
