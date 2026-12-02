<script lang="ts">
  import { reveal } from '$/lib/client/reveal'
  import { SKILL_ICONS } from '$/lib/data/skill-icons'

  interface Stage {
    /** The job this stage does, in a word */
    kicker: string
    name: string
    text: string
    /** What it was built from */
    parts?: string[]
  }

  interface Props {
    stages: Stage[]
  }

  const { stages }: Props = $props()

  // A part finds its icon by its own name, "API Gateway" under apigateway.
  // One with no icon is a plain chip.
  function iconOf(part: string) {
    return SKILL_ICONS[part.toLowerCase().replace(/[^a-z0-9]/g, '')]
  }
</script>

<ol class="pipeline" data-width="wide" style:--count={stages.length} use:reveal>
  {#each stages as stage, index (stage.name)}
    <li style:--at={index}>
      <p class="kicker"><span>{index + 1}</span>{stage.kicker}</p>
      <h3>{stage.name}</h3>
      <p class="text">{stage.text}</p>

      {#if stage.parts?.length}
        <ul class="parts">
          {#each stage.parts as part (part)}
            {@const Icon = iconOf(part)}
            <li>
              {#if Icon}
                <!-- A brand mark carries its own title, which would be read out before the name -->
                <span class="icon" aria-hidden="true"><Icon size={12} /></span>
              {/if}
              {part}
            </li>
          {/each}
        </ul>
      {/if}
    </li>
  {/each}
</ol>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .pipeline {
    --rail: 0.7rem;

    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--count), minmax(0, 1fr));
    gap: var(--space-sm);
    margin: var(--space-lg) 0 var(--space-xl);
    padding: calc(var(--rail) + var(--space-md)) 0 0;
    list-style: none;
    counter-reset: none;

    // The rail the data rides along, with a pulse travelling down it
    &::before,
    &::after {
      content: '';
      position: absolute;
      top: calc(var(--rail) / 2);
      left: 0;
      right: 0;
      height: 2px;
      border-radius: 2px;
    }

    &::before {
      background: linear-gradient(90deg, var(--tn-blue), var(--tn-violet), var(--tn-pink));
      opacity: 0.45;
    }

    &::after {
      background: linear-gradient(90deg, transparent, var(--tn-cyan), transparent) 0 0 / 18% 100% no-repeat;
      animation: travel 5s linear infinite;
    }
  }

  @keyframes travel {
    from {
      background-position: -25% 0;
    }

    to {
      background-position: 125% 0;
    }
  }

  .pipeline > li {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--space-2xs);
    margin: 0;
    padding: var(--space-sm);
    border: 1px solid var(--tn-line);
    border-radius: var(--border-radius);
    background: var(--tn-panel);
    text-align: left;

    // Where the stage hangs off the rail
    &::before {
      content: '';
      position: absolute;
      left: var(--space-sm);
      top: calc(-1 * (var(--space-md) + var(--rail)) - 1px);
      width: var(--rail);
      height: var(--rail);
      border: 2px solid var(--color-background);
      border-radius: 50%;
      background: color-mix(in srgb, var(--tn-blue), var(--tn-pink) calc(var(--at) / (var(--count) - 1) * 100%));
      z-index: 1;
    }
  }

  .kicker {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--color-link);

    span {
      font-variant-numeric: tabular-nums;
      color: var(--tn-dim);
    }
  }

  // Under the block root so it outranks the shared .markdown h3 rule
  .pipeline h3 {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: -0.01em;
    color: var(--color-primary);

    &::after {
      display: none;
    }
  }

  .pipeline .text {
    margin: 0;
    font-size: 0.875rem;
    line-height: 1.5;
    text-align: left;
    hyphens: manual;
  }

  .parts {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    margin: auto 0 0;
    padding: var(--space-2xs) 0 0;
    list-style: none;

    li {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      margin: 0;
      padding: 0.15rem 0.5rem;
      border-radius: 999px;
      background: color-mix(in srgb, var(--color-primary) 8%, transparent);
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--tn-dim);
    }

    .icon {
      display: flex;
    }
  }

  // Five across does not fit a narrow page, so the rail turns and runs down
  // the left edge
  @media (max-width: vars.$breakpoint-xl) {
    .pipeline {
      grid-template-columns: minmax(0, 1fr);
      padding: 0 0 0 calc(var(--rail) + var(--space-md));

      &::before,
      &::after {
        top: 0;
        bottom: 0;
        left: calc(var(--rail) / 2);
        right: auto;
        width: 2px;
        height: auto;
      }

      &::before {
        background: linear-gradient(180deg, var(--tn-blue), var(--tn-violet), var(--tn-pink));
      }

      &::after {
        background: linear-gradient(180deg, transparent, var(--tn-cyan), transparent) 0 0 / 100% 18% no-repeat;
        animation-name: travel-down;
      }
    }

    .pipeline > li::before {
      left: calc(-1 * (var(--space-md) + var(--rail)) + 1px);
      top: var(--space-sm);
    }
  }

  @keyframes travel-down {
    from {
      background-position: 0 -25%;
    }

    to {
      background-position: 0 125%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .pipeline::after {
      animation: none;
      opacity: 0;
    }
  }
</style>
