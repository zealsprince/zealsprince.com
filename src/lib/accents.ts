/**
 * Brand colour per project, one value per theme.
 *
 * The homepage journey marks and feature panels carry their project's accent
 * locally, so a page can show five projects without changing its own palette.
 * The values are lifted from each project's own site or marks:
 *
 * - rox: rox.music tokens (amber on near black, darker amber on light grey)
 * - hivecom: hivecom.net theme (lime, and the darker green its light theme uses)
 * - catlinman: catlinman.com's gold. The site is dark only, so the light value
 *   is that gold darkened until it reads on white
 * - lethal-company: the deep red both mod icons average out to
 * - me: the ink colour of this site's own me palette
 * - tenacity: the brand pink from its SCSS, darkened on light to read as text
 */
export interface Accent {
  light: string
  dark: string
}

export const accents: Record<string, Accent> = {
  'rox': { light: '#b07d00', dark: '#ffb300' },
  'hivecom': { light: '#69883e', dark: '#a7fc2f' },
  'catlinman': { light: '#875c0c', dark: '#fece7e' },
  'lethal-company': { light: '#a11d18', dark: '#e8503f' },
  'me': { light: '#9a4a12', dark: '#f0a64a' },
  'tenacity': { light: '#d1003f', dark: '#ff0153' },
}

/**
 * Resolve an accent prop. Accepts a key into the map above, a single colour
 * used for both themes, or an explicit pair.
 */
export function resolveAccent(accent: string | Accent | undefined): Accent | undefined {
  if (!accent)
    return undefined

  if (typeof accent === 'string')
    return accents[accent] ?? { light: accent, dark: accent }

  return accent
}

/** Inline style declaring both theme values, for a component root. */
export function accentStyle(accent: Accent | undefined): string {
  if (!accent)
    return ''

  return `--accent-light:${accent.light};--accent-dark:${accent.dark}`
}
