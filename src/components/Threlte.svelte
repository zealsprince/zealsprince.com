<script lang="ts">
  import type { SceneName } from '$/types/Scene'
  import type { Canvas as ThrelteCanvas } from '@threlte/core'
  import { browser } from '$app/environment'
  import { onDestroy, onMount } from 'svelte'
  import { loadScene } from '../scenes/index'

  interface Props {
    scene?: SceneName
    initialMode?: 'studio' | 'theatre' | 'viewer'
    editorModeActive?: boolean
    /** Mesh colour, driven by the page palette and active theme */
    sceneColor?: string
  }

  const {
    scene = 'SceneIndex' as SceneName,
    initialMode = 'viewer',
    editorModeActive = false,
    sceneColor = '#212429',
  }: Props = $props()

  // Deliberately $state + $effect rather than a writable $derived. The derived
  // form builds fine but leaves Scene null in a production build, so the canvas
  // never mounts. Dev is unaffected, which is what makes it easy to miss.
  // eslint-disable-next-line svelte/prefer-writable-derived
  let mode = $state(initialMode)

  $effect(() => {
    mode = initialMode
  })

  let showDevBar = $state(false)
  let containerVisible = $state(false)

  // Both come down once the page is up, so three.js never reaches a page
  // without a scene. A page with one has already been told to fetch them,
  // see hooks.server.ts.
  let Scene: Awaited<ReturnType<typeof loadScene>> | null = $state(null)
  let Canvas: typeof ThrelteCanvas | null = $state(null)
  let scrollY = $state(0)

  // Add mouseX and mouseY state and event handling
  let mouseX: number = $state(0)
  let mouseY: number = $state(0)

  async function load() {
    const [core, component] = await Promise.all([import('@threlte/core'), loadScene(scene)])

    Canvas = core.Canvas
    Scene = component
  }

  function switchMode(newMode: 'viewer' | 'studio' | 'theatre') {
    const oldMode = mode
    mode = newMode
    if (browser && window.location.hostname === 'localhost') {
      localStorage.setItem('threalte-mode', newMode)
      if (oldMode !== 'viewer' && newMode === 'viewer') {
        window.location.reload()
      }
      else if (oldMode === 'studio' && newMode === 'theatre') {
        window.location.reload()
      }
      else if (oldMode === 'theatre' && newMode === 'studio') {
        window.location.reload()
      }
    }
  }

  function exitEditorMode() {
    if (browser) {
      // Reset the mode to viewer
      localStorage.setItem('threalte-mode', 'viewer')

      const currentUrl = new URL(window.location.href)
      currentUrl.searchParams.delete('editor')
      window.location.href = currentUrl.toString()
    }
  }

  function handleScroll() {
    scrollY = window.scrollY || window.pageYOffset
  }

  function handleMouseMove(event: MouseEvent) {
    mouseX = event.clientX
    mouseY = event.clientY
  }

  onMount(() => {
    if (browser && window.location.hostname === 'localhost') {
      // Dev bar is shown only if editorModeActive is true
      showDevBar = editorModeActive

      if (editorModeActive) {
        // If not in active editor mode, restore mode from localStorage if present
        const saved = localStorage.getItem('threalte-mode')
        if (saved === 'studio' || saved === 'theatre' || saved === 'viewer') {
          mode = saved
        }
      }
    }
    load()
    setTimeout(() => {
      containerVisible = true
    }, 10) // allow DOM to render, then fade in
    if (browser) {
      window.addEventListener('scroll', handleScroll)
      window.addEventListener('mousemove', handleMouseMove)
    }
  })

  onDestroy(() => {
    if (browser) {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('mousemove', handleMouseMove)
    }
  })

  const currentMode = $derived(mode)
  const sceneProps = $derived({ editor: editorModeActive, scrollY, mouseX, mouseY, color: sceneColor })
</script>

{#if showDevBar}
  <div class="threalte-dev-bar">
    <button onclick={exitEditorMode}>Exit Editor</button>
    <button
      onclick={() => switchMode('viewer')}
      class:active={currentMode === 'viewer'}>Viewer</button
    >
    <button
      onclick={() => switchMode('studio')}
      class:active={currentMode === 'studio'}>Studio</button
    >
    <button
      onclick={() => switchMode('theatre')}
      class:active={currentMode === 'theatre'}>Theatre</button
    >
  </div>
{/if}

<div
  class="threalte-container"
  class:visible={containerVisible}
  style="width:100vw; height:100%; position:relative;"
>
  {#if Scene && Canvas}
    {#key `${currentMode}-${scene}`}
      {#if currentMode === 'studio'}
        {#await import('@threlte/studio') then { Studio }}
          <Canvas>
            <Studio>
              <Scene props={sceneProps} />
            </Studio>
          </Canvas>
        {/await}
      {:else if currentMode === 'theatre'}
        {#await import('@threlte/theatre') then { Theatre }}
          <Canvas>
            <Theatre>
              <Scene props={sceneProps} />
            </Theatre>
          </Canvas>
        {/await}
      {:else}
        <Canvas>
          <Scene props={sceneProps} />
        </Canvas>
      {/if}
    {/key}
  {/if}
</div>

<style>
  .threalte-dev-bar {
    position: fixed;
    bottom: 1.5rem;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(30, 30, 30, 0.9);
    color: #fff;
    border-radius: 1.5rem;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.2);
    padding: 0.5rem 0.5rem;
    display: flex;
    gap: 0.5rem;
    z-index: 100;
  }

  /* Studio's panes are fixed and as tall as their content. A scene with a lot
     of static state runs off the bottom of the window, so they scroll. */
  :global(body > .tp-dfwv) {
    max-height: calc(100vh - 72px - 5rem);
    overflow-y: auto;
  }

  .threalte-container {
    opacity: 0;
    transition: opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1);
    background: var(--color-background);
  }
  .threalte-container.visible {
    opacity: 1;
  }

  .threalte-dev-bar button {
    background: none;
    border: none;
    color: inherit;
    font-weight: bold;
    padding: 0.3rem 1rem;
    border-radius: 1rem;
    cursor: pointer;
    opacity: 0.7;
    transition:
      background 0.2s,
      opacity 0.2s;
  }

  .threalte-dev-bar button.active,
  .threalte-dev-bar button:focus {
    background: #fff;
    color: #222;
    opacity: 1;
  }
</style>
