/**
 * A page body is a list of blocks: runs of rendered markdown, and components
 * written in the content as `::name{props}` directives.
 *
 * Shared by the server loader, which produces the list, and the content
 * renderer, which walks it. Keeping the registry metadata here means the
 * loader can decide how to treat a directive's body without importing Svelte
 * components into server code.
 */
export type ContentBlock
  = | { kind: 'html', html: string }
    | { kind: 'component', name: string, props: Record<string, any>, id: string }

/**
 * How a directive's body is handed to its component.
 *
 * - `markdown`: rendered to HTML and passed as `html`
 * - `none`: the body is ignored
 */
export type BodyMode = 'markdown' | 'none'

/**
 * Every component that content may embed. A directive naming anything else is
 * dropped with a warning at build time rather than rendering as an error box.
 */
export const BLOCK_COMPONENTS: Record<string, { body: BodyMode }> = {
  cta: { body: 'none' },
  feature: { body: 'markdown' },
  stats: { body: 'none' },
  languages: { body: 'none' },
  skills: { body: 'markdown' },
  spinner: { body: 'none' },
}

export function isBlockComponent(name: string): boolean {
  return Object.hasOwn(BLOCK_COMPONENTS, name)
}

/**
 * A page's own components are named after its kit: `rox-benchmarks` belongs
 * to the rox kit. The loader only needs the prefix to let one through, the
 * kit itself maps the name to a Svelte file.
 */
export function isKitBlock(kit: string | undefined, name: string): boolean {
  return Boolean(kit) && name.startsWith(`${kit}-`)
}
