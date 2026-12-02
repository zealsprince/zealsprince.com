<script lang="ts">
  import { holdOnScroll } from '$/lib/client/hold'
  import { onMount } from 'svelte'

  interface Star {
    left: string
    top: string
    size: string
    opacity: number
    duration: string
    offset: string
  }

  interface StarPlane {
    multiplier: number
    stars: Star[]
  }

  interface Props {
    /** The nebula's canvas, for the stage to mount the shader on */
    shader?: HTMLCanvasElement
    /** The nebula has reached the level it holds at behind the article */
    onhold?: (settled: boolean) => void
    /** The shader is mounted and drawing, so the nebula can come up */
    lit?: boolean
  }

  let { shader = $bindable(), onhold, lit = false }: Props = $props()

  // hivecom.net's HomeBackdrop: 75 stars on five parallax planes, 40% of
  // them still
  const STAR_COUNT = 75
  const STAR_TRANSFORM_THRESHOLD = 0.4
  const PLANE_MULTIPLIERS = [0, 0.225, 0.45, 0.675, 0.9]

  // What the nebula keeps once the hero has gone, so the article has the
  // same thing behind it that a page with a scene does
  const HOLD = 0.6

  let backdrop: HTMLDivElement | undefined = $state()
  let planes: StarPlane[] = $state([])

  // Stars are placed against the window, the way HomeBackdrop does it
  function scatter(): StarPlane[] {
    const built: StarPlane[] = PLANE_MULTIPLIERS.map(multiplier => ({ multiplier, stars: [] }))
    const maxMultiplier = PLANE_MULTIPLIERS[PLANE_MULTIPLIERS.length - 1] ?? 1

    for (let i = 0; i < STAR_COUNT; i++) {
      const verticalRandom = Math.random()
      const multiplier = verticalRandom < STAR_TRANSFORM_THRESHOLD ? 0 : (verticalRandom - STAR_TRANSFORM_THRESHOLD) * 1.5
      const planeIndex = Math.round((multiplier / maxMultiplier) * (PLANE_MULTIPLIERS.length - 1))

      built[planeIndex].stars.push({
        left: `${Math.random() * window.innerWidth}px`,
        top: `${Math.random() * window.innerHeight}px`,
        size: `${Math.random() * 2 + 0.5}px`,
        opacity: Math.random() * 0.45 + 0.55,
        duration: `${Math.random() * 2000 + 2000}ms`,
        offset: `${Math.random() * 10000}ms`,
      })
    }

    return built
  }

  // The nebula dims over the first viewport and a half of scroll and drifts
  // up as it goes, down to the level it holds at. The stars only drift, and
  // they take that from --hold-shift in CSS.
  onMount(() => {
    planes = scatter()

    if (!backdrop)
      return

    return holdOnScroll(backdrop, {
      span: 1.6,
      floor: HOLD,
      shift: 110,
      onchange: (_progress, _level, settled) => onhold?.(settled),
    })
  })
</script>

<!-- Fixed behind the page, HomeBackdrop's layers. The article panel is a
     later sibling, so it slides over this the way it would a scene, and the
     nebula keeps shining through it. -->
<div class="hc-backdrop" bind:this={backdrop} aria-hidden="true">
  <div class="nebula">
    <div class="nebula-fx" class:lit>
      <canvas class="shader" bind:this={shader}></canvas>
      <div class="overlay"></div>
    </div>
  </div>

  {#each planes as plane (plane.multiplier)}
    <div class="star-plane" style:--plane-multiplier={plane.multiplier}>
      {#each plane.stars as star, index (index)}
        <span
          class="star"
          style:left={star.left}
          style:top={star.top}
          style:width={star.size}
          style:height={star.size}
          style:--base={star.opacity}
          style:--duration={star.duration}
          style:--offset={star.offset}
        ></span>
      {/each}
    </div>
  {/each}

  <span class="corner tl"></span>
  <span class="corner tr"></span>
  <span class="corner bl"></span>
  <span class="corner br"></span>
</div>

<style lang="scss">
  .hc-backdrop {
    --hc-bg: #111111;
    --hc-border: #282828;
    // holdOnScroll overrides these once mounted
    --hold: 1;
    --hold-shift: 0px;

    position: fixed;
    inset: 0;
    // inset alone follows the phone's browser chrome, and every canvas resize
    // clears it until the next paint, so the nebula flickers. lvh pins the height.
    height: 100vh;
    height: 100lvh;
    z-index: -1;
    pointer-events: none;
    background: var(--hc-bg);
  }

  :global(:root.light) .hc-backdrop {
    --hc-bg: #eeeeee;
    --hc-border: #c8c8c8;
  }

  .nebula {
    position: absolute;
    inset: 0;
    overflow: hidden;
    // No transition, so it tracks scroll immediately
    opacity: var(--hold, 1);
    will-change: opacity;
  }

  .nebula-fx {
    position: absolute;
    inset: 0;
  }

  .shader {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
    pointer-events: none;
    // Headroom for the parallax before the canvas edge shows
    transform: translate3d(0, var(--hold-shift, 0), 0) scale(1.4);
    will-change: transform;
  }

  // The opening: the shader loads a moment after the page, and the nebula
  // comes up once it is drawing instead of switching on. Only when app.html
  // stamped `reveal`.
  :global(.reveal) .nebula-fx .shader {
    opacity: 0;
    transition: opacity 1.6s ease-out;
  }

  :global(.reveal) .nebula-fx.lit .shader {
    opacity: 1;
  }

  // The stars are scattered on mount, so they come up too
  :global(.reveal) .star-plane {
    animation: stars-in 1.4s ease-out backwards;
  }

  @keyframes stars-in {
    from { opacity: 0; }
  }

  // Vignette keeps the hero legible. The bottom fade avoids a hard band.
  // It belongs to the hero: past it the article's own panel does that job,
  // and the vignette would only be hiding the nebula behind it.
  .overlay {
    position: absolute;
    inset: 0;
    opacity: calc(1 - var(--hold-progress, 0));
    background: radial-gradient(
      circle at 50% 50%,
      rgba(0, 0, 0, 0.78) 0%,
      rgba(0, 0, 0, 0.7) 32%,
      rgba(0, 0, 0, 0.48) 55%,
      rgba(0, 0, 0, 0.12) 70%,
      transparent 82%
    );

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      top: 55%;
      background: linear-gradient(transparent, var(--hc-bg) 100%);
    }
  }

  :global(:root.light) .overlay {
    background: radial-gradient(
      circle at 50% 50%,
      rgba(255, 255, 255, 0.75) 0%,
      rgba(255, 255, 255, 0.7) 32%,
      rgba(255, 255, 255, 0.55) 55%,
      rgba(255, 255, 255, 0.35) 70%,
      transparent 82%
    );
  }

  .star-plane {
    --plane-multiplier: 0;

    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    transform: translateY(calc(var(--hold-shift, 0px) * -0.5 * var(--plane-multiplier)));
    will-change: transform;
  }

  .star {
    position: absolute;
    border-radius: 50%;
    background: white;
    box-shadow: 0 0 2px rgba(255, 255, 255, 0.8);
    opacity: var(--base);
    animation: flicker var(--duration) linear infinite var(--offset);

    &::before,
    &::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      opacity: 0;
      animation: var(--duration) linear infinite var(--offset);
    }

    &::before {
      background: rgb(160, 210, 255);
      box-shadow: 0 0 8px rgb(120, 190, 255);
      animation-name: flash-blue;
    }

    &::after {
      background: rgb(255, 190, 190);
      box-shadow: 0 0 8px rgb(255, 120, 120);
      animation-name: flash-red;
    }
  }

  @keyframes flicker {
    0%,
    15%,
    25%,
    35%,
    55%,
    65%,
    75%,
    100% {
      opacity: var(--base);
    }

    10% {
      opacity: calc(var(--base) * 0.75);
    }

    20%,
    60% {
      opacity: calc(var(--base) * 0.85);
    }

    45% {
      opacity: calc(var(--base) * 0.7);
    }

    85% {
      opacity: calc(var(--base) * 0.8);
    }
  }

  @keyframes flash-blue {
    0%,
    15%,
    25%,
    100% {
      opacity: 0;
    }

    20% {
      opacity: calc(var(--base) * 0.85);
    }
  }

  @keyframes flash-red {
    0%,
    55%,
    65%,
    100% {
      opacity: 0;
    }

    60% {
      opacity: calc(var(--base) * 0.85);
    }
  }

  // FocusFrame's brackets, pulled inside the hero and clear of the bar
  .corner {
    position: absolute;
    width: 18px;
    height: 18px;
    border: 0 solid var(--hc-border);

    &.tl {
      top: calc(var(--chrome-height) + 24px);
      left: 24px;
      border-width: 2px 0 0 2px;
    }

    &.tr {
      top: calc(var(--chrome-height) + 24px);
      right: 24px;
      border-width: 2px 2px 0 0;
    }

    &.bl {
      bottom: 24px;
      left: 24px;
      border-width: 0 0 2px 2px;
    }

    &.br {
      right: 24px;
      bottom: 24px;
      border-width: 0 2px 2px 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .star,
    .star::before,
    .star::after {
      animation: none;
    }
  }
</style>
