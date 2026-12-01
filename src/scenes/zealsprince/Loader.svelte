<script lang="ts">
  import type { SceneProps } from '$/types/Scene'
  import type { Geometry } from './geometry/build'
  import type { Parts } from './specimen'
  import { nextTask } from '$/lib/client/task'
  import { onMount } from 'svelte'
  import Scene from '../SceneZealsprince.svelte'
  import { buildGeometry } from './geometry/build'
  import { unpack } from './portable'
  import { finishParts } from './specimen'

  interface Props {
    props: SceneProps
  }

  const { props }: Props = $props()

  // The scene mounts once there is something to mount
  let parts: Parts | undefined = $state.raw()

  // The specimen's geometry is a few hundred milliseconds of arithmetic. A
  // worker does it off the page's thread and hands the buffers over.
  function inWorker(): Promise<Geometry> {
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL('./build.worker.ts', import.meta.url), { type: 'module' })

      const settle = (finish: () => void) => {
        worker.terminate()
        finish()
      }

      worker.onmessage = ({ data }) => settle(() => (data.parts ? resolve(unpack(data.parts)) : reject(new Error(data.failed))))
      worker.onerror = event => settle(() => reject(new Error(event.message)))
      worker.postMessage(null)
    })
  }

  onMount(() => {
    let alive = true

    // Without a worker it is built here, in steps, with the thread handed
    // back between them
    inWorker()
      .catch(() => buildGeometry(nextTask))
      .then((geometry) => {
        if (alive)
          parts = finishParts(geometry)
      })

    return () => {
      alive = false
    }
  })
</script>

{#if parts}
  <Scene {props} {parts} />
{/if}
