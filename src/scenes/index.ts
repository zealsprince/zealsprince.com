import type { SceneProps } from '$/types/Scene'
import type { Component } from 'svelte'
import { SceneName } from '$/types/Scene'

type SceneComponent = Component<{ props: SceneProps }>

/**
 * Where each scene lives, relative to this folder. A scene, and three.js
 * with it, only comes down on a page that draws one. The prerender reads this
 * too, to have a page ask for its scene in the head, see hooks.server.ts.
 */
export const SCENE_FILES: Record<SceneName, string> = {
  [SceneName.SceneIndex]: './SceneIndex.svelte',
  [SceneName.SceneCubes]: './SceneCubes.svelte',
  // The loader builds the specimen's geometry, then mounts SceneZealsprince
  [SceneName.SceneZealsprince]: './zealsprince/Loader.svelte',
  [SceneName.SceneLethal]: './SceneLethal.svelte',
}

const loaders = import.meta.glob<{ default: SceneComponent }>([
  './Scene*.svelte',
  '!./SceneZealsprince.svelte',
  './zealsprince/Loader.svelte',
])

export async function loadScene(name: SceneName): Promise<SceneComponent> {
  const load = loaders[SCENE_FILES[name]] ?? loaders[SCENE_FILES[SceneName.SceneIndex]]

  return (await load()).default
}

/**
 * Scenes whose canvas rides up with the hero for the first screen of scroll
 * and only then pins behind the article. Their subject is tied to something
 * in the hero, and the page's own scrolling keeps the two together where a
 * scene redrawing its subject every frame to follow the scroll falls behind
 * on a phone. Such a scene gets a canvas two screens tall and draws its
 * subject in the top one.
 */
export const RIDING_SCENES: ReadonlySet<SceneName> = new Set([SceneName.SceneZealsprince])
