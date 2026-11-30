import type { PageLoad } from './$types'
import { loadKit } from '$lib/kits'

// The kit is a set of Svelte components, which cannot cross the wire from the
// server load. Resolving it here runs on both sides, so the page prerenders
// with its kit and hydrates with the same one.
export const load: PageLoad = async ({ data }) => {
  return {
    ...data,
    kit: await loadKit(data.frontmatter?.kit),
  }
}
