import yaml from 'js-yaml'

/**
 * A directive as written in markdown:
 *
 *     ::name{key: value, list: [a, b]}
 *     optional body, up to a line holding only `::`
 *     ::
 *
 * or `::name{...}::` and `::name::` on one line when there is no body.
 */
export interface Directive {
  name: string
  props: Record<string, any>
  body: string
  /** Offsets into the source, so the markdown around it can be sliced out. */
  start: number
  end: number
}

/**
 * Props are a YAML flow mapping, the same dialect as the frontmatter, so
 * `{columns: 3}` works without quoting every key. The braces are matched by
 * depth rather than by regex so a prop can hold a nested mapping or a list of
 * mappings, which a panel's stat list needs.
 */
function parseProps(name: string, source: string): Record<string, any> {
  try {
    const parsed = yaml.load(source)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed))
      return parsed as Record<string, any>

    console.warn(`Props for directive ${name} are not a mapping, ignoring them`)
  }
  catch (e) {
    console.warn(`Failed to parse props for directive ${name}:`, e)
  }

  return {}
}

/** Index just past the brace that closes the one at `open`, or -1. */
function closingBrace(source: string, open: number): number {
  let depth = 0
  let quote: string | null = null

  for (let i = open; i < source.length; i++) {
    const ch = source[i]

    // Braces inside quoted strings do not count
    if (quote) {
      if (ch === quote)
        quote = null
      continue
    }

    if (ch === '"' || ch === '\'') {
      quote = ch
    }
    else if (ch === '{') {
      depth++
    }
    else if (ch === '}') {
      depth--
      if (depth === 0)
        return i + 1
    }
  }

  return -1
}

const OPEN = /^::(\w[\w-]*)/gm

/**
 * Every directive in a markdown source, in order. Anything that opens like a
 * directive but never closes is left in the markdown as written.
 */
export function findDirectives(source: string): Directive[] {
  const found: Directive[] = []
  let match: RegExpExecArray | null

  // eslint-disable-next-line no-cond-assign
  while ((match = OPEN.exec(source)) !== null) {
    const name = match[1]
    const start = match.index
    let cursor = start + match[0].length
    let props: Record<string, any> = {}

    if (source[cursor] === '{') {
      const close = closingBrace(source, cursor)
      if (close === -1)
        continue

      props = parseProps(name, source.slice(cursor, close))
      cursor = close
    }

    // Inline close: `::name{...}::`
    if (source.startsWith('::', cursor)) {
      found.push({ name, props, body: '', start, end: cursor + 2 })
      OPEN.lastIndex = cursor + 2
      continue
    }

    // Block form: the body runs to the next line that is only `::`
    if (source[cursor] !== '\n')
      continue

    const closeLine = /^::[ \t]*$/m
    const rest = source.slice(cursor + 1)
    const closeMatch = closeLine.exec(rest)
    if (!closeMatch)
      continue

    const body = rest.slice(0, closeMatch.index).trim()
    const end = cursor + 1 + closeMatch.index + closeMatch[0].length

    found.push({ name, props, body, start, end })
    OPEN.lastIndex = end
  }

  return found
}
