<script lang="ts">
  import type { SceneProps } from '$/types/Scene'
  import type { Mesh, Object3D, Points, Texture } from 'three'
  import type { Refs } from './zealsprince/frame'
  import type { Textures } from './zealsprince/materials'
  import type { Post } from './zealsprince/post/composer'
  import type { Parts } from './zealsprince/specimen'
  import { accent } from '$/kits/me/accent.svelte'
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { nextFrame, nextTask } from '$/lib/client/task'
  import { theme } from '$/lib/client/theme.svelte'
  import { getPalette } from '$/lib/palettes'
  import { T, useTask, useThrelte } from '@threlte/core'
  import { onDestroy, onMount, untrack } from 'svelte'
  import { createBackdrop } from './zealsprince/backdrop'
  import { precompile } from './zealsprince/compile'
  import { byTheme, lights, preview, stage } from './zealsprince/controls.svelte'
  import { printPixel, TRANSMISSION_SCALE } from './zealsprince/dials'
  import { createFrame } from './zealsprince/frame'
  import { createMaterials, dressMaterials } from './zealsprince/materials'
  import { createComposer } from './zealsprince/post/composer'
  import { createMeshes } from './zealsprince/specimen'
  import { buildEnvironment, disposeTextures, loadTextures } from './zealsprince/textures'
  import { applyMaterials, applyTheme, createLook, tunePost } from './zealsprince/theme'

  interface Props {
    props: SceneProps
    /** The procedural geometry, built by the loader before this mounts */
    parts: Parts
  }

  const { props, parts: built }: Props = $props()

  // In the editor the plain scene draws through Threlte's own render, so
  // Studio's camera and modes work on it. The finished render chain runs in
  // the viewer, and in the editor while Preview is on.
  const editor = untrack(() => props.editor ?? false)
  const finished = $derived(!editor || preview.post)

  const { scene, renderer, dpr, size, invalidate, autoRender, renderStage } = useThrelte()

  const parts = untrack(() => built)
  const materials = createMaterials(parts.island)
  const meshes = createMeshes(parts, materials)
  const backdrop = createBackdrop()
  const look = createLook(theme.current)
  const reduced = prefersReducedMotion()
  const textureLoad = loadTextures(renderer)

  const refs: Refs = $state({
    crystalMeshes: Array.from({ length: parts.crystals.length }),
    gardenMeshes: Array.from({ length: parts.garden.garden.length }),
    hangerMeshes: Array.from({ length: parts.island.hangers.length }),
  })

  // Raw state, so the theme effect reruns once the composer exists and picks
  // up the post controls from then on
  let post: Post | undefined = $state.raw()
  let environment: Texture | undefined
  let shown = $state(editor)
  let drawn = true
  let pageHidden = $state(typeof document !== 'undefined' && document.hidden)

  const palette = $derived(getPalette('me', theme.current))

  // Finer print on a small screen, where the specimen is only so many
  // printed pixels across. The canvas is two screens tall, so the screen is
  // the window's own height.
  const pixel = $derived(printPixel($size.width, window.innerHeight))

  // The visit's colour, which the stage picks on mount
  const highlight = $derived(theme.current === 'dark' ? accent.dark : accent.light)

  const step = createFrame({
    refs,
    parts,
    meshes,
    materials,
    backdrop,
    look,
    renderer,
    reduced,
    invalidate,
    size: () => size.current,
    getProps: () => props,
    getPost: () => post,
    isShown: () => shown,
  })

  $effect(() => {
    applyTheme(theme.current, palette, highlight, { scene, look, parts, meshes, materials, backdrop, post, editor: !finished })
    invalidate()
  })

  $effect(() => {
    applyMaterials(materials)
    invalidate()
  })

  const { start, stop } = useTask('zealsprince-crystal', step.step, { autoStart: false, autoInvalidate: false })

  useTask('zealsprince-render', () => {
    if (!finished || !refs.camera)
      return

    if (!post) {
      post = createComposer(renderer, scene, refs.camera)
      tunePost(post, look, palette)
    }

    post.render(size.current.width, size.current.height, renderer.getPixelRatio())

    // The canvas waits unseen for this, its first frame, and fades up from it
    if (!drawn) {
      drawn = true
      renderer.domElement.style.opacity = '1'
    }
  }, { stage: renderStage, autoInvalidate: false })

  // The backdrop stays alive behind the article; the frame drops to the
  // backdrop alone when the specimen is out of view, and stops with the tab
  $effect(() => {
    if (finished && !pageHidden) {
      start()
      invalidate()
    }
    else {
      stop()
    }
  })

  // The finished render chain takes over the renderer, and hands it back
  // exactly as it found it: on teardown, and when Preview goes off in the
  // editor. One canvas pixel per printed pixel, whatever the display, set by
  // the effect after this one.
  $effect(() => {
    if (!finished)
      return

    return untrack(() => {
      const ratioBefore = dpr.current
      const canvas = renderer.domElement
      const renderingBefore = canvas.style.imageRendering
      const opacityBefore = canvas.style.opacity
      const transitionBefore = canvas.style.transition

      // The backdrop used to appear whole the moment the scene first drew,
      // over a page that had been sitting plain. It fades up instead. The
      // editor keeps its canvas as it is.
      if (!editor) {
        drawn = false
        canvas.style.opacity = '0'
        canvas.style.transition = reduced ? 'none' : `opacity ${stage.fadeIn}s ease`
      }
      const rendered = autoRender.current

      canvas.style.imageRendering = 'pixelated'
      renderer.transmissionResolutionScale = TRANSMISSION_SCALE
      autoRender.set(false)

      if (editor)
        step.reveal(false)

      invalidate()

      return () => {
        autoRender.set(rendered)
        dpr.set(ratioBefore)
        canvas.style.imageRendering = renderingBefore
        canvas.style.opacity = opacityBefore
        canvas.style.transition = transitionBefore

        if (editor)
          step.rest()
      }
    })
  })

  $effect(() => {
    if (finished)
      dpr.set(1 / pixel)
  })

  // Objects let in per frame while the specimen warms up behind the veil
  const WARM_BATCH = 5

  async function prepare(textures: Promise<Textures>) {
    // Three heavy steps, with the thread handed back between them
    environment = buildEnvironment(renderer, scene)

    await nextTask()

    dressMaterials(materials, await textures, renderer)

    await nextTask()

    if (refs.camera)
      await precompile(renderer, scene, refs.camera, nextTask)
  }

  onMount(() => {
    let alive = true

    const onVisibility = () => {
      pageHidden = document.hidden
    }

    document.addEventListener('visibilitychange', onVisibility)

    // The editor shows the specimen at once
    if (editor) {
      step.rest()
      prepare(textureLoad).catch(() => {}).finally(invalidate)

      return () => {
        alive = false
        document.removeEventListener('visibilitychange', onVisibility)
      }
    }

    // Two frames, so the backdrop has been shown before the heavy work
    // starts
    let wait = requestAnimationFrame(() => {
      wait = requestAnimationFrame(async () => {
        if (!alive || !refs.camera)
          return

        try {
          await prepare(textureLoad)
        }
        catch {
          // A failed precompile just means the first visible frame compiles
        }

        if (!alive)
          return

        // The first frame that draws the specimen uploads every buffer it
        // has, which is one long block. Behind the solid veil it is let in a
        // few objects a frame instead. Under reduced motion there is no veil
        // to do it behind.
        if (!reduced && refs.rig) {
          const drawn: Object3D[] = []

          refs.rig.traverse((object) => {
            if ((object as Mesh).isMesh || (object as Points).isPoints)
              drawn.push(object)
          })

          for (const object of drawn)
            object.visible = false

          shown = true
          step.cover()

          for (let from = 0; from < drawn.length; from += WARM_BATCH) {
            for (const object of drawn.slice(from, from + WARM_BATCH))
              object.visible = true

            invalidate()

            await nextFrame()
          }

          if (!alive)
            return
        }

        shown = true
        step.reveal()
      })
    })

    return () => {
      alive = false
      cancelAnimationFrame(wait)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  })

  onDestroy(() => {
    scene.environment = null
    scene.background = null
    environment?.dispose()

    post?.dispose()
    meshes.dispose()
    materials.dispose()
    backdrop.dispose()
    textureLoad.then(disposeTextures)
  })
</script>

<!-- Manual: the frame loop sets the aspect and the view, since the canvas can be taller than the screen the lens is for -->
<T.PerspectiveCamera name="Camera" bind:ref={refs.camera} makeDefault manual position={[0, 0, stage.cameraZ]} fov={stage.fov} near={0.1} far={60} />

<T.DirectionalLight name="Key light" position={[lights.key.x, lights.key.y, lights.key.z]} intensity={lights.keyIntensity} />
<T.DirectionalLight name="Rim light" position={[lights.rim.x, lights.rim.y, lights.rim.z]} color={highlight} intensity={lights.rimIntensity} />
<T.AmbientLight name="Ambient light" intensity={lights.ambient} />

<!-- Placed on the specimen by the frame loop, and by its rest in the editor -->
<T.PointLight name="Lantern" bind:ref={refs.lantern} color={highlight} intensity={byTheme(theme.current, lights.lanternLight, lights.lanternDark)} distance={lights.lanternDistance} decay={lights.lanternDecay} />

<T is={backdrop.mesh} name="Backdrop" visible={finished} />

<T.Group name="Rig" bind:ref={refs.rig} visible={shown}>
  {#each parts.garden.garden as piece, i (i)}
    <T.Mesh name={`Garden glass ${i + 1}`} bind:ref={refs.gardenMeshes[i]} geometry={piece.geometry} material={materials.garden[piece.layer]} />
  {/each}

  <T is={meshes.driftMesh} name="Loose petals" />
  <T is={meshes.motePoints} name="Dust" />

  <T.Group name="Spinner" bind:ref={refs.spinner}>
    <T.Group name="Specimen" bind:ref={refs.specimen} position={[0, stage.specimenY, 0]}>
      <T.Mesh name="Island rock" geometry={parts.island.rockGeometry} material={materials.rock} />
      <T is={meshes.rootMesh} name="Roots" />

      {#each parts.island.hangers as hanger, i (i)}
        <T.Mesh name={`Hanging stone ${i + 1}`} bind:ref={refs.hangerMeshes[i]} geometry={hanger.geometry} material={materials.rock} />
      {/each}
      <T is={meshes.grassMesh} name="Grass" />
      <T is={meshes.capMesh} name="Mushroom caps" />
      <T is={meshes.mushroomStemMesh} name="Mushroom stems" />
      <T is={meshes.outcropMesh} name="Outcrops" />

      {#each meshes.pebbleMeshes as pebble, i (i)}
        <T is={pebble} name={`Pebbles ${i + 1}`} />
      {/each}

      <T.Mesh name="Crystal 1" bind:ref={refs.crystalMeshes[0]} geometry={parts.crystals[0].geometry} material={materials.glass} position={[0, 0, 0]} rotation={[0.05, 0.4, -0.1]}>
        <T.Mesh name="Fractures" geometry={parts.fractureGeometry} material={materials.fracture} renderOrder={5} />
      </T.Mesh>
      <T.Mesh name="Crystal 2" bind:ref={refs.crystalMeshes[1]} geometry={parts.crystals[1].geometry} material={materials.glass} position={[-0.95, -1.35, 0.35]} rotation={[0.2, 1.1, 0.55]} />
      <T.Mesh name="Crystal 3" bind:ref={refs.crystalMeshes[2]} geometry={parts.crystals[2].geometry} material={materials.glass} position={[0.9, -1.5, -0.15]} rotation={[-0.15, 2.2, -0.62]} />

      {#each parts.crystals.slice(3) as piece, i (i)}
        <T.Mesh name={`Cluster crystal ${i + 1}`} bind:ref={refs.crystalMeshes[i + 3]} geometry={piece.geometry} material={materials.glass} position={piece.position} rotation={piece.rotation} />
      {/each}

      {#each meshes.petalMeshes as petal, i (i)}
        <T is={petal.mesh} name={`Petals ${petal.name}`} />
      {/each}

      {#each meshes.centreMeshes as centre, i (i)}
        <T is={centre.mesh} name={`Flower centres ${i + 1}`} />
      {/each}

      {#each meshes.leafMeshes as leaf, i (i)}
        <T is={leaf} name={`Leaves ${i + 1}`} />
      {/each}

      <T.Mesh name="Stems" geometry={meshes.stemGeometry} material={materials.stem} />
    </T.Group>
  </T.Group>
</T.Group>

{#each parts.glints.glints as glint, i (i)}
  <T is={glint.sprite} name={`Glint ${i + 1}`} />
{/each}

<T is={backdrop.veil} name="Veil" />
