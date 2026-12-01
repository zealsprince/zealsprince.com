import { SceneName } from '$/types/Scene'

import SceneCubes from './SceneCubes.svelte'
import SceneIndex from './SceneIndex.svelte'
import SceneLethal from './SceneLethal.svelte'
// The loader builds the specimen's geometry, then mounts SceneZealsprince
import SceneZealsprince from './zealsprince/Loader.svelte'

// These need to be mapped and correlated with the SceneName enum.
export const sceneMap = {
  [SceneName.SceneIndex]: SceneIndex,
  [SceneName.SceneCubes]: SceneCubes,
  [SceneName.SceneZealsprince]: SceneZealsprince,
  [SceneName.SceneLethal]: SceneLethal,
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
