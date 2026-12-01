<script lang="ts">
  import { reveal } from '$/lib/client/reveal'
  import { classify, run } from './engine'
  import { EXAMPLES } from './rules'

  let picked = $state(0)
  let expression = $state(EXAMPLES[0].expression)
  let source = $state(JSON.stringify(EXAMPLES[0].resource, null, 2))

  const tokens = $derived(classify(expression))

  // The resource is whatever is in the box. Until it parses there is nothing
  // to run the rule against.
  const parsed = $derived.by(() => {
    try {
      const value: unknown = JSON.parse(source)
      if (typeof value !== 'object' || value === null || Array.isArray(value))
        return { error: 'A resource is a JSON object.' }

      return { resource: value as Record<string, unknown> }
    }
    catch (error) {
      return { error: (error as Error).message }
    }
  })

  const verdict = $derived(parsed.resource ? run(expression, parsed.resource) : undefined)

  const outcome = $derived.by(() => {
    if (!verdict || verdict.error)
      return 'error'

    return verdict.violation ? 'violation' : 'pass'
  })

  function pick(index: number) {
    picked = index
    expression = EXAMPLES[index].expression
    source = JSON.stringify(EXAMPLES[index].resource, null, 2)
  }
</script>

<section class="rule" data-width="wide" use:reveal>
  <div class="examples" role="group" aria-label="Rules to try">
    {#each EXAMPLES as example, index (example.id)}
      <button type="button" class:on={index === picked} aria-pressed={index === picked} onclick={() => pick(index)}>
        {example.id}
      </button>
    {/each}
  </div>

  <p class="title">{EXAMPLES[picked].title}</p>

  <div class="bench">
    <div class="inputs">
      <label>
        <span>Rule</span>
        <textarea class="expression" rows="2" spellcheck="false" autocapitalize="off" autocomplete="off" bind:value={expression}></textarea>
      </label>

      <!-- The same rule again, each word coloured by the job it does -->
      <p class="tokens" aria-hidden="true">
        {#each tokens as token, index (index)}
          <span class={token.kind}>{token.text}</span>
        {/each}
      </p>

      <label>
        <span>Resource</span>
        <textarea class="resource" rows="9" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" bind:value={source}></textarea>
      </label>
    </div>

    <div class="result {outcome}" aria-live="polite">
      <p class="verdict">
        {#if outcome === 'violation'}
          Violation
        {:else if outcome === 'pass'}
          Passes
        {:else}
          Not a rule yet
        {/if}
      </p>

      {#if parsed.error}
        <p class="error">The resource does not parse: {parsed.error}</p>
      {:else if verdict?.error}
        <p class="error">{verdict.error}</p>
      {/if}

      {#if verdict?.steps.length}
        <ol class="trace">
          {#each verdict.steps as step, index (index)}
            <li class:hit={step.hit} style:--depth={step.depth}>{step.text}</li>
          {/each}
        </ol>
      {/if}

      <ul class="legend" aria-hidden="true">
        <li class="field">field</li>
        <li class="type">type</li>
        <li class="operator">operator</li>
        <li class="value">value</li>
        <li class="join">join</li>
      </ul>
    </div>
  </div>
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .rule {
    --field: var(--color-primary);
    --type: var(--tn-violet-ink);
    --operator: var(--tn-blue-ink);
    --value: var(--tn-cyan-ink);
    --join: var(--color-link);

    margin-block: var(--space-md) var(--space-xl);
    padding: var(--space-sm);
    border: 1px solid var(--tn-line);
    border-radius: calc(var(--border-radius) + var(--space-2xs));
    background: var(--tn-panel);
    text-align: left;
  }

  .examples {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;

    button {
      padding: 0.3rem 0.7rem;
      border: 1px solid var(--tn-line);
      border-radius: 999px;
      background: none;
      color: var(--tn-dim);
      font-family: var(--font-mono);
      font-size: 0.78rem;
      cursor: pointer;
      transition:
        color 0.2s ease,
        border-color 0.2s ease,
        background-color 0.2s ease;

      &:hover {
        color: var(--color-primary);
      }

      &.on {
        border-color: color-mix(in srgb, var(--color-link) 55%, transparent);
        background: color-mix(in srgb, var(--color-link) 14%, transparent);
        color: var(--color-primary);
      }

      &:focus-visible {
        outline: 2px solid var(--color-link);
        outline-offset: 2px;
      }
    }
  }

  .rule .title {
    margin: var(--space-xs) 0 var(--space-sm);
    font-size: 1.05rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--color-primary);
    text-align: left;
    hyphens: manual;
  }

  .bench {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: var(--space-sm);
  }

  .inputs {
    display: flex;
    flex-direction: column;
    gap: var(--space-xs);
    min-width: 0;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: var(--space-3xs);

    span {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--tn-dim);
    }
  }

  textarea {
    width: 100%;
    padding: 0.6rem 0.75rem;
    border: 1px solid var(--tn-line);
    border-radius: var(--border-radius);
    background: var(--tn-well);
    color: var(--color-primary);
    font-family: var(--font-mono);
    font-size: 0.82rem;
    line-height: 1.55;
    resize: vertical;

    &:focus-visible {
      outline: 2px solid var(--color-link);
      outline-offset: 1px;
    }
  }

  .rule .tokens {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    margin: 0;
    font-family: var(--font-mono);
    font-size: 0.78rem;
    line-height: 1.3;

    span {
      padding: 0.15rem 0.45rem;
      border-radius: 0.35rem;
      background: color-mix(in srgb, currentColor 12%, transparent);
      overflow-wrap: anywhere;
    }
  }

  .field {
    color: var(--field);
  }

  .type {
    color: var(--type);
  }

  .operator {
    color: var(--operator);
  }

  .value {
    color: var(--value);
  }

  .join {
    color: var(--join);
  }

  // ── The answer and how the engine got there ──
  .result {
    --tone: var(--tn-dim);

    display: flex;
    flex-direction: column;
    gap: var(--space-xs);
    min-width: 0;
    padding: var(--space-sm);
    border: 1px solid color-mix(in srgb, var(--tone) 45%, transparent);
    border-radius: var(--border-radius);
    background: color-mix(in srgb, var(--tone) 7%, var(--tn-well));
    transition:
      border-color 0.25s ease,
      background-color 0.25s ease;

    &.violation {
      --tone: var(--color-link);
    }

    &.pass {
      --tone: var(--tn-pass);
    }
  }

  .rule .verdict {
    margin: 0;
    font-size: 1.6rem;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.02em;
    color: var(--tone);
    text-align: left;
    hyphens: manual;
  }

  .rule .error {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 0.8rem;
    line-height: 1.5;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .trace {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    margin: 0;
    padding: 0;
    list-style: none;
    font-family: var(--font-mono);
    font-size: 0.78rem;
    line-height: 1.5;

    li {
      margin: 0;
      padding-left: calc(var(--depth) * 1rem + 0.7rem);
      border-left: 2px solid color-mix(in srgb, var(--color-primary) 14%, transparent);
      overflow-wrap: anywhere;
    }

    .hit {
      border-left-color: var(--tone);
      color: var(--color-primary);
    }
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2xs) var(--space-xs);
    margin: auto 0 0;
    padding: var(--space-2xs) 0 0;
    list-style: none;
    font-family: var(--font-mono);
    font-size: 0.72rem;

    li {
      margin: 0;
    }

    li::before {
      content: '';
      display: inline-block;
      width: 0.55rem;
      height: 0.55rem;
      margin-right: 0.35rem;
      border-radius: 2px;
      background: currentColor;
    }
  }

  @media (max-width: vars.$breakpoint-lg) {
    .bench {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: vars.$breakpoint-md) {
    .rule {
      padding: var(--space-xs);
    }

    // Under 16px iOS Safari zooms the page when a field takes focus
    textarea {
      font-size: 1rem;
    }
  }
</style>
