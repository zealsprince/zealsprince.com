import type { Frontmatter } from '$types/Content'
import type { Component } from 'svelte'

/**
 * A kit is everything one page owns: the stage in its hero, and the content
 * components only that page uses. The chrome bar, the hero's title and links,
 * the footer and the spacing scale stay with the shell, so pages differ in
 * character and agree on how you move through them.
 *
 * A kit lives in `src/kits/<name>/index.ts` and a page opts in with
 * `kit: <name>` in its frontmatter. Kits are loaded on demand, so a page only
 * ships its own.
 */
export interface Kit {
  /**
   * The showpiece in the middle of the hero. The shell puts the title bottom
   * left and the links bottom right around it, so a stage carries neither.
   */
  stage?: Component<StageProps>
  /** Content components, keyed by directive name. Every name starts `<kit>-`. */
  blocks?: Record<string, Component<any>>
  /**
   * The kit presents the frontmatter gallery itself, so the shell leaves its
   * own grid out instead of showing every image twice.
   */
  ownsGallery?: boolean
}

export interface StageProps {
  frontmatter: Frontmatter
}

const loaders = import.meta.glob<{ default: Kit }>('../kits/*/index.ts')

export async function loadKit(name: string | undefined): Promise<Kit | undefined> {
  if (!name)
    return undefined

  const load = loaders[`../kits/${name}/index.ts`]
  if (!load) {
    console.warn(`No kit named ${name}, the page falls back to the default shell`)
    return undefined
  }

  return (await load()).default
}
