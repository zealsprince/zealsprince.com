<script lang="ts">
  import type { StageProps } from '$/lib/kits'
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { onMount } from 'svelte'
  import { IMG } from './screens'

  const { frontmatter }: StageProps = $props()

  // Painted back to front: compliance and the Tenacity AI cost report behind,
  // CTRL's home page on top. `large` is the width of a copy at about the
  // master's own size, for a wide screen at twice the pixels. The AI master is
  // barely wider than 1800, so it has none.
  const CARDS = [
    { image: 'ctrl-compliance-heatmap', place: 'left', large: 2560 },
    { image: 'ai-reporting-costs', place: 'right', large: 0 },
    { image: 'ctrl-home-dark', place: 'front', large: 2560 },
  ]

  function srcset(card: (typeof CARDS)[number]) {
    const sizes = [`${IMG}/${card.image}-720.webp 720w`, `${IMG}/${card.image}-1800.webp 1800w`]

    if (card.large)
      sizes.push(`${IMG}/${card.image}-${card.large}.webp ${card.large}w`)

    return sizes.join(', ')
  }

  // How quickly the deck catches up with the pointer, per frame
  const EASE = 0.08

  let stage: HTMLElement | undefined = $state()

  onMount(() => {
    if (prefersReducedMotion() || !stage)
      return

    const node = stage
    const target = { x: 0, y: 0 }
    const lean = { x: 0, y: 0 }
    let frame = 0

    function settle() {
      lean.x += (target.x - lean.x) * EASE
      lean.y += (target.y - lean.y) * EASE

      node.style.setProperty('--lean-x', lean.x.toFixed(3))
      node.style.setProperty('--lean-y', lean.y.toFixed(3))

      const moving = Math.abs(target.x - lean.x) > 0.002 || Math.abs(target.y - lean.y) > 0.002
      frame = moving ? requestAnimationFrame(settle) : 0
    }

    function aim(x: number, y: number) {
      target.x = x
      target.y = y

      if (!frame)
        frame = requestAnimationFrame(settle)
    }

    function move(event: PointerEvent) {
      // A finger is scrolling the page, not pointing at anything
      if (event.pointerType === 'touch')
        return

      const box = node.getBoundingClientRect()

      aim(
        ((event.clientX - box.left) / box.width - 0.5) * 2,
        ((event.clientY - box.top) / box.height - 0.5) * 2,
      )
    }

    const rest = () => aim(0, 0)

    node.addEventListener('pointermove', move)
    node.addEventListener('pointerleave', rest)

    return () => {
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerleave', rest)
      cancelAnimationFrame(frame)
    }
  })
</script>

<div
  bind:this={stage}
  class="stage-tenacity"
  role="img"
  aria-label={`${frontmatter.heading ?? 'Tenacity'}: the CTRL home dashboard, with its compliance heatmap and a Tenacity AI cost report behind it.`}
>
  <!-- The gradient blobs CTRL drew behind its sign-up and home pages -->
  <div class="blobs" aria-hidden="true">
    <span class="blob one"></span>
    <span class="blob two"></span>
    <span class="blob three"></span>
  </div>

  <div class="deck" aria-hidden="true">
    {#each CARDS as card, index (card.image)}
      <div class="card {card.place}" style:--order={index}>
        <img
          src="{IMG}/{card.image}-1800.webp"
          srcset={srcset(card)}
          sizes="(max-width: 600px) 80vw, (max-width: 1440px) 60vw, 50vw"
          alt=""
          width="1800"
          height="1086"
          decoding="async"
          fetchpriority={card.place === 'front' ? 'high' : 'auto'}
        />
      </div>
    {/each}
  </div>
</div>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .stage-tenacity {
    --lean-x: 0;
    --lean-y: 0;

    position: relative;
    display: grid;
    place-items: center;
    width: 100%;
    max-width: 100%;
    height: var(--stage-height);
    max-height: var(--stage-height);
    perspective: 1600px;
  }

  // ── Blobs ──
  // They drift against the lean, so the deck reads as sitting in front
  .blobs {
    position: absolute;
    inset: 0;
    pointer-events: none;
    translate: calc(var(--lean-x) * -18px) calc(var(--lean-y) * -12px);
  }

  .blob {
    position: absolute;
    border-radius: 58% 42% 47% 53% / 46% 55% 45% 54%;
    animation: morph 18s ease-in-out infinite alternate;
  }

  .one {
    top: 2%;
    right: 4%;
    width: min(40vw, 34rem);
    aspect-ratio: 1.15;
    background: linear-gradient(135deg, #7c8cf8, #3f8ff5 55%, #5fe3d4);
  }

  .two {
    bottom: 4%;
    left: 5%;
    width: min(28vw, 23rem);
    aspect-ratio: 1;
    background: linear-gradient(150deg, var(--tn-pink), var(--tn-purple));
    animation-duration: 23s;
    animation-delay: -8s;
  }

  .three {
    top: 9%;
    left: 27%;
    width: min(11vw, 8rem);
    aspect-ratio: 1.1;
    background: linear-gradient(135deg, var(--tn-magenta), var(--tn-violet));
    animation-duration: 14s;
    animation-delay: -3s;
  }

  @keyframes morph {
    0% {
      border-radius: 58% 42% 47% 53% / 46% 55% 45% 54%;
      rotate: -4deg;
    }

    50% {
      border-radius: 44% 56% 61% 39% / 57% 41% 59% 43%;
    }

    100% {
      border-radius: 63% 37% 42% 58% / 40% 62% 38% 60%;
      rotate: 7deg;
    }
  }

  // ── The deck ──
  // As wide as the page allows, and never so tall it leaves the stage. Half
  // the window on a wide screen, so a 2560 one shows the screens at a size
  // their own text can be read at.
  .deck {
    --card: min(80rem, max(54rem, 50vw), 60vw, calc(var(--stage-height) * 0.78 * 1.658));

    position: relative;
    width: var(--card);
    aspect-ratio: 1.658;
    transform-style: preserve-3d;
    transform: rotateX(calc(var(--lean-y) * -5deg)) rotateY(calc(var(--lean-x) * 7deg));
    animation: bob 9s ease-in-out infinite;
  }

  @keyframes bob {
    50% {
      translate: 0 -0.5rem;
    }
  }

  .card {
    position: absolute;
    inset: 0;
    border: 1px solid color-mix(in srgb, #ffffff 16%, transparent);
    border-radius: 0.9rem;
    overflow: hidden;
    background: #140d26;
    box-shadow: 0 2.2rem 5rem -1.5rem rgb(8 4 20 / 0.7);
    animation: rise 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) both;
    animation-delay: calc(var(--order) * 0.12s + 0.1s);

    img {
      display: block;
      width: 100%;
      height: 100%;
      margin: 0;
      object-fit: cover;
      object-position: top;
    }
  }

  @keyframes rise {
    from {
      opacity: 0;
      translate: 0 2.5rem;
    }
  }

  .front {
    transform: translateZ(70px);
  }

  .left,
  .right {
    filter: brightness(0.82) saturate(0.9);
  }

  .left {
    transform: translate3d(-44%, 5%, -170px) rotateY(20deg) scale(0.84);
  }

  .right {
    transform: translate3d(44%, 5%, -170px) rotateY(-20deg) scale(0.84);
  }

  // A phone is taller than it is wide, so the fan becomes a stack
  @media (max-width: vars.$breakpoint-md) {
    .deck {
      --card: min(80vw, calc(var(--stage-height) * 0.4 * 1.658));
    }

    .left {
      transform: translate3d(-5%, -66%, -120px) scale(0.9);
    }

    .right {
      transform: translate3d(5%, 66%, -120px) scale(0.9);
    }

    .one {
      width: 62vw;
    }

    .two {
      width: 46vw;
    }

    .three {
      width: 18vw;
      left: 8%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .blob,
    .deck,
    .card {
      animation: none;
    }
  }
</style>
