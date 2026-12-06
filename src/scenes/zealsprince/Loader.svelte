<script lang="ts">
  import type { SceneProps } from '$/types/Scene'
  import type { Texture } from 'three'
  import type { Parts } from './specimen'
  import { nextTask } from '$/lib/client/task'
  import { useThrelte } from '@threlte/core'
  import { onMount } from 'svelte'
  import Scene from '../SceneZealsprince.svelte'
  import { buildGeometry } from './geometry/build'
  import { unpack } from './portable'
  import { buildOffThread } from './prebuild'
  import { finishParts } from './specimen'
  import { buildEnvironment, disposeTextures, loadTextures } from './textures'

  interface Props {
    props: SceneProps
  }

  const { props }: Props = $props()

  const { renderer, scene } = useThrelte()

  // The scene mounts once there is something to mount
  let parts: Parts | undefined = $state.raw()

  // What the specimen is dressed in needs no geometry, so it is got ready
  // while the worker builds that: the textures come down and go up to the
  // GPU, and the room they reflect is rendered. Otherwise this thread would
  // only be waiting.
  const textures = loadTextures(renderer)
  let environment: Texture | undefined

  onMount(() => {
    let alive = true

    // The worker is usually at it already, started by the page's stage.
    // Without a worker it is built here, in steps, with the thread handed
    // back between them.
    buildOffThread()
      .then(unpack)
      .catch(() => buildGeometry(nextTask))
      .then((geometry) => {
        if (alive)
          parts = finishParts(geometry)
      })

    environment = buildEnvironment(renderer, scene)

    return () => {
      alive = false
      scene.environment = null
      environment?.dispose()
      textures.then(disposeTextures)
    }
  })
</script>

{#if parts}
  <Scene {props} {parts} {textures} />
{/if}
