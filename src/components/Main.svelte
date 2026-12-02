<script lang="ts">
  import type { ContentBlock } from '$/lib/blocks'
  import type { ContentData, GallerySection, NavItem } from '$types/Content'
  import { theme } from '$/lib/client/theme.svelte'
  import { buildCrumbs, slugFromPath } from '$/lib/navigation'
  import { getPalette } from '$/lib/palettes'
  import { HOME_SLUG, pagePath } from '$/lib/site'
  import { RIDING_SCENES } from '$/scenes'
  import { SceneName } from '$/types/Scene'
  import { page } from '$app/state'
  import { onMount } from 'svelte'
  import { fly } from 'svelte/transition'
  import Content from './Content.svelte'
  import Footer from './Footer.svelte'
  import Gallery from './Gallery.svelte'
  import Head from './Head.svelte'
  import Links from './Links.svelte'
  import Navigation from './Navigation.svelte'
  import ThemeToggle from './ThemeToggle.svelte'
  import Threalte from './Threlte.svelte'
  import Trail from './Trail.svelte'

  interface Props {
    data: ContentData
    editor?: boolean
  }

  const { data, editor = false }: Props = $props()

  const isHome = $derived(page.url.pathname === '/')

  // Layout data, so it is here on the error page too
  const navItems: NavItem[] = $derived(page.data?.navItems ?? [])
  const slug = $derived(slugFromPath(page.url.pathname))
  const crumbs = $derived(buildCrumbs(slug, navItems))
  const currentLabel = $derived(
    data.frontmatter?.navigation || data.frontmatter?.heading || '',
  )

  // What the trail shows. The menu files every page under a section, so the
  // trail leads with that instead of the home page's name: zealsprince sits
  // under About, not under Andrew Lake. The structured data keeps the real
  // page hierarchy, which is what a crawler wants.
  const section = $derived(data.frontmatter?.category ?? 'About')
  const sectionHref = $derived(isHome ? undefined : pagePath(HOME_SLUG))
  const trailCrumbs = $derived(crumbs.filter(crumb => crumb.slug !== HOME_SLUG))

  // Derived, not copied into $state by an effect. Effects do not run during
  // SSR, so the effect version prerendered every page with an empty body and
  // only filled it in once the client hydrated.
  const blocks: ContentBlock[] = $derived(editor ? [] : (data.blocks ?? []))
  const gallery: GallerySection[] = $derived(editor ? [] : (data.gallery ?? []))

  let minifyHeader: boolean = $state(false)
  let contentBody: HTMLElement | undefined = $state() // Reference to the content body element

  const styleClass = $derived(data.frontmatter?.style ?? '')

  // The page's own stage and components, when it has a kit. The name goes on
  // <main> so a kit's stylesheet can scope itself to its own page.
  const kit = $derived(editor ? undefined : data.kit)
  const kitName = $derived(kit ? data.frontmatter?.kit : undefined)
  const Stage = $derived(kit?.stage)

  // Scene is used in both modes. `scene: none` in the frontmatter is a page
  // that draws its own backdrop, so it gets no WebGL canvas at all.
  const sceneless = $derived(data.scene === 'none')
  const scene: SceneName = $derived(
    sceneless ? SceneName.SceneIndex : ((data.scene as SceneName) ?? SceneName.SceneIndex),
  )

  // Drives the scene mesh colour. The CSS custom properties come from
  // paletteStyleTag, which emits both themes at once.
  const palette = $derived(getPalette(data.frontmatter?.style, theme.current))

  function handleScroll() {
    if (editor)
      return // No scroll handling for header in editor mode
    const scrollY = window.scrollY || window.pageYOffset
    const hideThreshold = window.innerHeight * 0.8
    minifyHeader = scrollY > hideThreshold
  }

  function scrollToContent(event: MouseEvent) {
    event.preventDefault()

    if (contentBody) {
      contentBody.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  }

  onMount(() => {
    if (editor)
      return // No scroll listener setup in editor mode

    window.addEventListener('scroll', handleScroll)
    handleScroll() // Initial check
    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  })
</script>

{#if editor}
  <!-- Editor Mode: Only Threalte, configured for editing -->
  <main class="editor-mode">
    <Threalte {scene} editorModeActive={true} sceneColor={palette.scene} />
  </main>
{:else}
  <!-- Default Content Display -->
  <main class={styleClass} data-kit={kitName}>
    {#if !sceneless}
      <div class="scene" class:rides={RIDING_SCENES.has(scene)} data-scene={scene}>
        <Threalte {scene} sceneColor={palette.scene} />
      </div>
    {/if}

    <!-- Three slots: menu, where you are, appearance. The trail takes the
         middle so it stays centred regardless of how wide either control is. -->
    <div class="chrome">
      <div class="chrome-left">
        <Navigation items={navItems} />
      </div>
      <div class="chrome-center">
        {#if minifyHeader}
          <!-- Rises from below, following the direction the page just scrolled,
               rather than dropping in against it. -->
          <div transition:fly={{ y: 20, duration: 200, opacity: 0 }}>
            <Trail {section} {sectionHref} crumbs={trailCrumbs} current={currentLabel} />
          </div>
        {/if}
      </div>
      <div class="chrome-right">
        <ThemeToggle />
      </div>
    </div>

    <!-- Same frame on every page: the title bottom left, the links bottom
         right, and whatever the page wants to show in the room between. -->
    <section class="hero">
      {#if Stage}
        <div class="hero-stage">
          <Stage frontmatter={data.frontmatter} />
        </div>
      {/if}

      <div class="hero-foot">
        <a class="hero-title" class:away={minifyHeader} href="#content" onclick={scrollToContent}>
          <h1 class="heading">{data.frontmatter.heading}</h1>
  <Head frontmatter={data.frontmatter ?? {}} {crumbs} {currentLabel} />      </a>

        <div class="hero-links">
          <Links links={data.links} />
        </div>
      </div>
    </section>

    <div id="content" class="content" bind:this={contentBody}>
      <article>
        <div class="markdown prose">
          <Content {blocks} kitBlocks={kit?.blocks} />
        </div>

        {#if gallery.length > 0 && !kit?.ownsGallery}
          <div class="gallery shell">
            <Gallery images={gallery} />
          </div>
        {/if}
      </article>

      <Footer />
    </div>
  </main>
{/if}

<style lang="scss">
  @use "@/vars.scss" as vars;

  main {
    z-index: 1;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;

    /* Nothing a page draws past the side of the screen gets to widen the
       document. Hivecom's satellites orbit out past the edge of a phone, and
       the rule on body alone did not stop iPhone Safari panning over to
       them. Clip, not hidden: hidden would make this a scroll box, and
       sticky layers inside would stick to it. */
    overflow-x: clip;
  }

  .scene {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
  }

  /* Two screens tall and stuck one screen above the top, so it scrolls with
     the hero for exactly one screen and then stays put with its lower half
     filling the view. The negative margin takes it back out of the flow. */
  .scene.rides {
    position: sticky;
    top: -100lvh;
    flex: none;
    height: 200lvh;
    margin-bottom: -200lvh;
  }

  /* On a page shorter than the canvas it would hang out of the bottom and
     add to the scroll. Clip, not hidden: hidden would make this the box the
     canvas sticks to. */
  main:has(> .scene.rides) {
    overflow-y: clip;
  }

  /* Fixed control bar. Menu and theme toggle group on the left, the trail rides
     in on the right once the hero is gone. */
  .chrome {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 30;
    /* Menu, then the trail straight after it, then the toggle pushed to the
       far side. Phones centre the trail instead, see the media query. */
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: var(--space-md);
    padding: var(--space-md) var(--space-lg);
    pointer-events: none;
    /* Pinned, so a kit that changes the page's type leaves the bar alone */
    font-family: var(--font-shell);

    > * {
      pointer-events: auto;
    }

    /* Its own layer rather than a background on the bar, so the blur sits
       behind the controls without the dropdown inheriting it. */
    &::before {
      content: "";
      position: absolute;
      inset: 0;
      background: color-mix(in srgb, var(--color-background) 45%, transparent);
      border-bottom: 1px solid color-mix(in srgb, var(--color-secondary) 70%, transparent);
      backdrop-filter: blur(16px);
      pointer-events: none;
      z-index: -1;
    }
  }

  .chrome-left {
    display: flex;
    align-items: center;
    justify-self: start;
  }

  .chrome-center {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    min-width: 0;
  }

  .chrome-right {
    display: flex;
    align-items: center;
    justify-self: end;
  }

  /* Hero. One frame for every page, so the pages can differ in what they show
     without the title and links moving around between them. */
  .hero {
    /* One line of title plus the padding around it. Kits size their stage
       against --stage-height, so it has to be known without measuring. */
    --hero-title-size: clamp(2rem, 4.2vw, var(--font-size-lg));
    --hero-foot: calc(var(--hero-title-size) + var(--space-md) + var(--space-lg));
    --stage-height: calc(100svh - var(--chrome-height) - var(--hero-foot) - var(--space-md));

    position: relative;
    z-index: 5;
    width: 100%;
    display: flex;
    flex-direction: column;

    /* As tall as the screen gets, with the title and links kept to the part
       a phone's toolbar leaves showing. Where the toolbar floats over the
       page as glass, iPhone Safari for one, a hero that stopped at the small
       viewport let the article start underneath it and show through. The
       two heights are the same on a desktop, so nothing moves there. */
    min-height: 100lvh;
    padding-bottom: calc(100lvh - 100svh);
  }

  .hero-stage {
    flex: 1 1 auto;
    min-height: 0;
    display: grid;
    place-items: center;
    padding: calc(var(--chrome-height) + var(--space-md)) var(--gutter) 0;
  }

  .hero-foot {
    /* Pushed down when there is no stage above it to do the pushing */
    margin-top: auto;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-md);
    padding: var(--space-md) var(--gutter) var(--space-lg);
    font-family: var(--font-shell);
  }

  /* The title is the scroll affordance, same as it was before. It fades with
     a class instead of leaving the DOM, so the stage above it never resizes. */
  .hero-title {
    display: block;
    min-width: 0;
    color: inherit;
    transition:
      opacity 0.7s ease,
      transform 0.7s ease;

    &.away {
      opacity: 0;
      transform: translateY(-60px);
      transition-duration: 0.2s;
    }

    &:hover .heading {
      color: var(--color-link);
    }
  }

  .heading {
    color: var(--color-primary);
    font-size: var(--hero-title-size);
    font-weight: var(--font-weight-light);
    line-height: 1;
    text-transform: uppercase;
    margin: 0;
    max-width: 100%;
    overflow-wrap: break-word;
    transition: color 0.2s ease;
  }

  .hero-links {
    flex: none;
    /* Sits on the title's baseline instead of the bottom of its line box */
    padding-bottom: calc(var(--hero-title-size) * 0.12);
  }

  .content {
    position: relative;
    width: 100%;
    min-height: 60vh;
    border-top: var(--content-edge, 1px solid var(--color-secondary));
    background: var(--content-surface, color-mix(in srgb, var(--color-background) 88%, transparent));
    backdrop-filter: var(--content-filter, blur(20px));
    z-index: 5;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: var(--space-2xl);
  }

  article {
    width: 100%;
  }

  /* Full width. The column widths come from the grid on .content-blocks in
     app.scss, which is what lets a block break out of the reading measure. */
  .prose {
    color: var(--color-text);
  }

  .gallery {
    width: 100%;
    margin-top: var(--space-2xl);
  }

  .editor-mode {
    width: 100vw;
    height: 100vh;
    display: flex;
    align-items: stretch;
    justify-content: stretch;
  }
  .editor-mode > :global(div) {
    flex-grow: 1;
  }

  @media (max-width: vars.$breakpoint-lg) {
    .chrome {
      padding: var(--space-sm) var(--space-md);
    }

    .content {
      padding-top: var(--space-xl);
    }
  }

  /* A long title and a row of links do not fit on one line on a phone */
  @media (max-width: vars.$breakpoint-md) {
    /* Equal outer columns, so the page name is centred on the screen rather
       than on whatever space the controls happen to leave */
    .chrome {
      grid-template-columns: 1fr auto 1fr;
    }

    .chrome-center {
      justify-content: center;
    }

    // The links stand in a column up the right edge, over the stage's
    // corner. Out of the flow, so however many there are the foot stays one
    // line of title tall and the stage keeps its height.
    .hero-foot {
      position: relative;
    }

    .hero-title {
      // Clear of the column: one link wide, plus the gap
      max-width: calc(100% - 32px - var(--space-sm));
    }

    .hero-links {
      position: absolute;
      right: var(--gutter);
      bottom: var(--space-lg);
      padding-bottom: 0;

      :global(.social-links) {
        flex-direction: column;
      }
    }
  }
</style>
