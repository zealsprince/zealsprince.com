<script lang="ts">
  import { landed, leaving } from '$/lib/client/arrival'
  import { onNavigate } from '$app/navigation'
  import { page } from '$app/state'

  import { fade } from 'svelte/transition'
  import '@fontsource-variable/commissioner'
  import '../app.scss'
  // No longer exporting data, since layout no longer receives navItems

  const { children } = $props()

  // One page goes, then the next comes. Both are in the document while that
  // happens, and left in the flow the arriving page sits under the leaving
  // one, fades in down there where nobody sees it, and jumps to the top the
  // moment the old one is removed.
  //
  // The arriving page is not fully there until LEAVE + LEAVE + ARRIVE, since
  // the fade in waits out the fade out. Keep that sum short: the navigation
  // can't start it until the route's data and kit have loaded, so it is time
  // added on top of the fetch, not spent during it.
  const LEAVE = 120
  const ARRIVE = 200

  // So the leaving page is taken out of the flow and pinned where it was
  // scrolled to. The arriving one gets the top of the document to itself,
  // and the scroll going back to zero under it moves nothing you can see.
  // SvelteKit has already reset the scroll by the time the page starts to
  // leave, so where it was is noted as the navigation begins.
  let scrolledTo = 0

  onNavigate((navigation) => {
    scrolledTo = window.scrollY

    // Stages hold their openings until the old page is out of the way
    if (navigation.to?.url.pathname !== navigation.from?.url.pathname)
      leaving()
  })

  function pin(event: Event) {
    const leaving = event.currentTarget as HTMLElement

    leaving.style.top = `${-scrolledTo}px`
    leaving.classList.add('leaving')
  }
</script>

<div class="layout-root">
  {#key page.url.pathname}
    <div class="page" in:fade={{ duration: ARRIVE, delay: LEAVE }} out:fade={{ duration: LEAVE }} onoutrostart={pin} onoutroend={landed}>
      {@render children()}
    </div>
  {/key}
</div>

<style>
  .layout-root {
    font-size: var(--font-size-medium);
    font-family: var(--font-family);

    background: var(--color-background);
    color: var(--color-text);

    transition:
      background 0.2s ease-in-out,
      color 0.2s ease-in-out;

    z-index: -10;
  }

  .page:global(.leaving) {
    position: fixed;
    left: 0;
    right: 0;
    pointer-events: none;
  }
</style>
