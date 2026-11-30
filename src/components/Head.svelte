<script lang="ts">
  import type { Crumb, Frontmatter } from '$types/Content'
  import { getPalettePair, paletteStyleTag } from '$/lib/palettes'
  import { structuredDataTag } from '$/lib/schema'
  import {
    absolute,
    isoDate,
    resolvePageTitle,
    SITE_AUTHOR,
    SITE_DESCRIPTION,
    SITE_IMAGE,
    SITE_LOCALE,
    SITE_NAME,
    SITE_ORIGIN,
    SITE_TWITTER,
  } from '$/lib/site'
  import { page } from '$app/state'

  interface Props {
    frontmatter: Frontmatter
    crumbs: Crumb[]
    currentLabel: string
  }

  const { frontmatter, crumbs, currentLabel }: Props = $props()

  const pageTitle = $derived(resolvePageTitle(frontmatter))
  const pageDescription = $derived(frontmatter.description ?? SITE_DESCRIPTION)
  const pageImage = $derived(absolute(frontmatter.image ?? SITE_IMAGE))
  // page.url.pathname already carries the trailing slash from the kit config
  const canonical = $derived(`${SITE_ORIGIN}${page.url.pathname}`)
  const isHome = $derived(page.url.pathname === '/')

  // `hidden` keeps a page out of the menu and the sitemap, but the page is
  // still prerendered and reachable, so it needs telling not to be indexed too.
  const noindex = $derived(frontmatter.hidden === true)

  const isPost = $derived(frontmatter.category === 'Blog')
  const published = $derived(isoDate(frontmatter.date))

  const jsonLd = $derived(structuredDataTag({
    frontmatter,
    canonical,
    title: pageTitle,
    description: pageDescription,
    image: pageImage,
    isHome,
    crumbs,
    currentLabel,
  }))

  // theme-color is emitted per scheme rather than following the toggle, because
  // the pages are prerendered and a single reactive tag bakes in whichever
  // theme the server happened to render. Media-scoped tags are right from first
  // paint for anyone on their OS setting, which is nearly everyone. Someone who
  // pins the opposite theme gets a browser chrome colour that lags the page.
  const palettePair = $derived(getPalettePair(frontmatter.style))
</script>

<svelte:head>
  <title>{pageTitle}</title>
  <meta name="description" content={pageDescription} />
  <meta name="author" content={SITE_AUTHOR} />
  <link rel="canonical" href={canonical} />
  {#if noindex}
    <meta name="robots" content="noindex, follow" />
  {/if}

  <meta property="og:title" content={pageTitle} />
  <meta property="og:description" content={pageDescription} />
  <meta property="og:type" content={isPost ? 'article' : 'website'} />
  <meta property="og:site_name" content={SITE_NAME} />
  <meta property="og:locale" content={SITE_LOCALE} />
  <meta property="og:url" content={canonical} />
  <meta property="og:image" content={pageImage} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content={pageTitle} />
  {#if isPost}
    <meta property="article:author" content={SITE_AUTHOR} />
    {#if published}
      <meta property="article:published_time" content={published} />
    {/if}
  {/if}

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content={SITE_TWITTER} />
  <meta name="twitter:creator" content={SITE_TWITTER} />
  <meta name="twitter:title" content={pageTitle} />
  <meta name="twitter:description" content={pageDescription} />
  <meta name="twitter:image" content={pageImage} />

  <meta name="theme-color" content={palettePair.light.background} media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content={palettePair.dark.background} media="(prefers-color-scheme: dark)" />

  <!-- Page palette, both themes. Inline so it lands before first paint. -->
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- generated from a static palette map -->
  {@html paletteStyleTag(frontmatter.style ?? '')}

  <!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON.stringify output with `<` escaped -->
  {@html jsonLd}
</svelte:head>
