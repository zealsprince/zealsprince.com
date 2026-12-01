<script lang="ts">
  import type { SceneProps } from '$/types/Scene'
  import type { Parts } from './specimen'
  import { nextTask } from '$/lib/client/task'
  import { onMount } from 'svelte'
  import Scene from '../SceneZealsprince.svelte'
  import { buildParts } from './specimen'

  interface Props {
    props: SceneProps
  }

  const { props }: Props = $props()

  // The specimen's geometry is built in steps with the thread handed back
  // between them, so the page keeps answering while it does. The scene
  // mounts once there is something to mount.
  let parts: Parts | undefined = $state.raw()

  onMount(() => {
    let alive = true

    buildParts(nextTask).then((built) => {
      if (alive)
        parts = built
    })

    return () => {
      alive = false
    }
  })
</script>

{#if parts}
  <Scene {props} {parts} />
{/if}
