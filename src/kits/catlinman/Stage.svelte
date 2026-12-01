<script lang="ts">
  import type { StageProps } from '$/lib/kits'
  import Logo from './Logo.svelte'
  import Particles from './Particles.svelte'

  const { frontmatter }: StageProps = $props()

  // Hover lights the logo, a tap or Enter pins it for touch and keyboard
  let hovered = $state(false)
  let focused = $state(false)
  let pinned = $state(false)
  let mark: HTMLElement | undefined = $state()

  // The particles hold off until the logo opens, so the page comes up as one
  let arrived = $state(false)

  const lit = $derived(hovered || focused || pinned)
</script>

<Particles obstacle={mark} go={arrived} />

<div class="stage-catlinman">
  <button
    bind:this={mark}
    type="button"
    class="mark"
    aria-pressed={pinned}
    aria-label="The {frontmatter.heading ?? frontmatter.title} logo"
    onclick={() => (pinned = !pinned)}
    onpointerenter={event => (hovered = event.pointerType !== 'touch')}
    onpointerleave={() => (hovered = false)}
    onfocus={() => (focused = true)}
    onblur={() => {
      focused = false
      pinned = false
    }}
  >
    <Logo {lit} onarrive={() => (arrived = true)} />
  </button>
</div>

<style lang="scss">
  @use "@/vars.scss" as vars;

  // As large as the stage allows, the logo is the whole point of it
  .stage-catlinman {
    position: relative;
    display: grid;
    place-items: center;
    width: min(100%, calc(100vw - 2 * var(--gutter)), var(--stage-height));
    max-height: var(--stage-height);
    aspect-ratio: 1;

    // A phone is narrower than the stage is tall, so the logo is let past
    // both edges of the screen to fill more of it
    @media (max-width: vars.$breakpoint-md) {
      --wide: min(128vw, var(--stage-height));

      width: var(--wide);
      max-width: none;

      // Wider than its cell, which would start it at the left edge. The
      // negative margins put the overhang on both sides.
      margin-inline: calc((100% - var(--wide)) / 2);
    }
  }

  .mark {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: -4%;
    }
  }
</style>
