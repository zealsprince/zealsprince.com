export type Theme = 'light' | 'dark'

/**
 * Every colour a page can theme. Anything not listed here stays fixed in
 * app.scss. Keys map to `--color-<key>` custom properties, except the two
 * gallery entries which keep their existing variable names.
 */
export interface Palette {
  background: string
  text: string
  link: string
  primary: string
  secondary: string
  /** Hue-blend layer over gallery thumbnails. `none` disables the tint. */
  galleryMix: string
  galleryPadding: string
  borderRadius: string
  /** Base colour for meshes in cube scenes. */
  scene: string
}

export interface PalettePair {
  light: Palette
  dark: Palette
}

const defaults = {
  galleryMix: 'none',
  galleryPadding: '0',
  borderRadius: '0.5rem',
}

export const palettes: Record<string, PalettePair> = {
  // Used by any page that doesn't set `style` in its frontmatter
  'default': {
    light: {
      ...defaults,
      background: '#ffffff',
      text: '#191a19',
      link: '#ee184a',
      primary: '#000000',
      secondary: '#191a19',
      galleryMix: 'color-mix(in srgb, var(--color-background) 100%, transparent)',
      galleryPadding: '0.4rem',
      scene: '#212429',
    },
    dark: {
      ...defaults,
      background: '#0d0e10',
      text: '#e6e7e8',
      link: '#ff3d6b',
      primary: '#ffffff',
      secondary: '#e6e7e8',
      galleryMix: 'color-mix(in srgb, var(--color-background) 100%, transparent)',
      galleryPadding: '0.4rem',
      scene: '#e6e7e8',
    },
  },

  'index': {
    light: {
      ...defaults,
      background: '#ffffff',
      text: '#212429',
      link: '#f31554',
      primary: '#212429',
      secondary: '#e4e4e4',
      scene: '#212429',
    },
    dark: {
      ...defaults,
      background: '#0d0e10',
      text: '#e8e9ea',
      link: '#ff3d6b',
      primary: '#e8e9ea',
      secondary: '#2a2c30',
      scene: '#e8e9ea',
    },
  },

  // Paper and ink. Light is a sketchbook page, dark is the same page under a
  // desk lamp, and the amber of the old palette survives as the ink colour.
  'me': {
    light: {
      ...defaults,
      background: '#f3ebdb',
      text: '#2b2219',
      link: '#9a4a12',
      primary: '#1c150f',
      secondary: '#d6c6a6',
      borderRadius: '0',
      scene: '#b49a70',
    },
    dark: {
      ...defaults,
      background: '#16110c',
      text: '#eadcc2',
      link: '#f0a64a',
      primary: '#f7ecd6',
      secondary: '#3e3123',
      borderRadius: '0',
      scene: '#6e5638',
    },
  },

  // Project pages wear their project's own colours. Values come from each
  // project's site tokens; see src/lib/accents.ts for where each was lifted.
  'rox': {
    light: {
      ...defaults,
      background: '#ededed',
      text: '#3f3f3f',
      link: '#7d5800',
      primary: '#1a1a1a',
      secondary: '#b3b3b3',
      borderRadius: '0',
      scene: '#b07d00',
    },
    dark: {
      ...defaults,
      background: '#121212',
      text: '#c0c0c0',
      link: '#ffb300',
      primary: '#e0e0e0',
      secondary: '#333333',
      borderRadius: '0',
      scene: '#ffb300',
    },
  },

  'hivecom': {
    light: {
      ...defaults,
      background: '#eeeeee',
      text: '#1a1a1a',
      // hivecom.net's #69883e darkened until it passes 4.5:1 as link text
      link: '#4e6a28',
      primary: '#000000',
      secondary: '#c8c8c8',
      scene: '#69883e',
    },
    dark: {
      ...defaults,
      background: '#111111',
      text: '#d6d6d6',
      link: '#a7fc2f',
      primary: '#ffffff',
      secondary: '#282828',
      scene: '#a7fc2f',
    },
  },

  'catlinman': {
    light: {
      ...defaults,
      background: '#f7f1e3',
      text: '#33302a',
      link: '#875c0c',
      primary: '#262523',
      secondary: '#d9cfb4',
      scene: '#c9a24a',
    },
    dark: {
      ...defaults,
      background: '#181818',
      text: '#d8d4c6',
      link: '#fece7e',
      primary: '#fffff5',
      secondary: '#262523',
      scene: '#fece7e',
    },
  },

  // Light is company paperwork: form stock and stamp red. Dark is the ship's
  // terminal, warm phosphor on a near black screen.
  'lethal-company': {
    light: {
      ...defaults,
      borderRadius: '0',
      background: '#ece6d8',
      text: '#241e18',
      link: '#a11d18',
      primary: '#1a1410',
      secondary: '#c9bca3',
      scene: '#a11d18',
    },
    dark: {
      ...defaults,
      borderRadius: '0',
      background: '#0a0706',
      text: '#e3d3bd',
      link: '#e8503f',
      primary: '#f6e7d0',
      secondary: '#33211b',
      scene: '#b10000',
    },
  },

  // Tenacity's own brand: the pink and the deep navy of the CTRL dark theme.
  // The pink is darkened on light until it passes 4.5:1 as link text.
  'tenacity': {
    light: {
      ...defaults,
      borderRadius: '0.75rem',
      background: '#f6f4fb',
      text: '#2b2440',
      link: '#d1003f',
      primary: '#140d26',
      secondary: '#d8d1ea',
      scene: '#ff0153',
    },
    dark: {
      ...defaults,
      borderRadius: '0.75rem',
      background: '#140d26',
      text: '#d6d0e6',
      link: '#ff0153',
      primary: '#ffffff',
      secondary: '#2e2350',
      scene: '#ff0153',
    },
  },
}

export function getPalettePair(style: string | undefined): PalettePair {
  return (style && palettes[style]) || palettes.default
}

export function getPalette(style: string | undefined, theme: Theme): Palette {
  return getPalettePair(style)[theme]
}

/**
 * Both themes for a page, scoped to the class the pre-paint script in app.html
 * stamps on <html>. Emitting both means the correct theme is right on first
 * paint and toggling is a class swap rather than a re-render.
 */
export function paletteStyleTag(style: string | undefined): string {
  const pair = getPalettePair(style)

  return `<style>`
    + `:root.light{${paletteToCss(pair.light)}}`
    + `:root.dark{${paletteToCss(pair.dark)}}`
    + `</style>`
}

/** Serialise a palette into a CSS custom property declaration block. */
export function paletteToCss(palette: Palette): string {
  return [
    `--color-background:${palette.background}`,
    `--color-text:${palette.text}`,
    `--color-link:${palette.link}`,
    `--color-primary:${palette.primary}`,
    `--color-secondary:${palette.secondary}`,
    `--gallery-mix-expression:${palette.galleryMix}`,
    `--gallery-img-padding:${palette.galleryPadding}`,
    `--border-radius:${palette.borderRadius}`,
  ].join(';')
}
