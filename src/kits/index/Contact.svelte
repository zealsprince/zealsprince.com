<script lang="ts">
  import { reveal } from '$/lib/client/reveal'
  import { Check, Copy, FileUser } from '@lucide/svelte'

  interface Document {
    label: string
    href: string
  }

  interface Props {
    email: string
    /** CV downloads, one per language */
    cv?: Document[]
    /** Body markdown, rendered by the loader */
    html?: string
  }

  const { email, cv = [], html }: Props = $props()

  let copied = $state(false)

  async function copy() {
    await navigator.clipboard.writeText(email)
    copied = true

    setTimeout(() => {
      copied = false
    }, 1600)
  }
</script>

<section class="contact" data-width="wide" use:reveal>
  {#if html}
    <div class="note">
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- rendered from the site's own markdown -->
      {@html html}
    </div>
  {/if}

  <a class="address" href="mailto:{email}">{email}</a>

  <div class="actions">
    <button type="button" class="copy" onclick={copy}>
      {#if copied}
        <Check size={14} aria-hidden="true" />
      {:else}
        <Copy size={14} aria-hidden="true" />
      {/if}
      {copied ? 'Copied' : 'Copy address'}
    </button>

    {#each cv as document (document.href)}
      <a href={document.href} target="_blank" rel="noopener">
        <FileUser size={14} aria-hidden="true" />
        CV, {document.label}
      </a>
    {/each}
  </div>
</section>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .contact {
    display: flex;
    flex-direction: column;
    gap: var(--space-sm);
    padding-block: var(--space-md) var(--space-lg);
  }

  .note :global(p) {
    margin: 0;
    text-align: start;
  }

  /* As large as the line allows. An address is one unbreakable word, so the
     size has to give before the layout does. */
  .address {
    align-self: flex-start;
    max-width: 100%;
    color: var(--color-primary);
    font-size: clamp(1.4rem, 6.2vw, 5rem);
    font-weight: var(--font-weight-light);
    line-height: 1.1;
    letter-spacing: -0.02em;
    overflow-wrap: anywhere;
    background: linear-gradient(var(--color-link), var(--color-link)) left bottom / 0 1px no-repeat;
    transition:
      background-size 0.4s cubic-bezier(0.2, 0.7, 0.2, 1),
      color 0.2s ease;

    &:hover {
      background-size: 100% 1px;
    }
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-xs);

    button,
    a {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.4rem 0.9rem;
      border: 1px solid var(--color-secondary);
      border-radius: 999px;
      background: none;
      color: var(--color-text);
      font: inherit;
      font-size: 0.8rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;
      transition:
        border-color 0.2s ease,
        color 0.2s ease;

      &:hover,
      &:focus-visible {
        border-color: var(--color-link);
        color: var(--color-link) !important;
      }
    }

    // Copying is the thing most people came to do
    .copy {
      border-color: color-mix(in srgb, var(--color-link) 60%, transparent);
      color: var(--color-link);
    }
  }

  // On a phone it is a card to act on: everything on the centre line, the
  // address on one line, and the buttons wide enough for a thumb
  @media (max-width: vars.$breakpoint-md) {
    .contact {
      align-items: center;
      gap: var(--space-md);
      text-align: center;
    }

    .note :global(p) {
      text-align: center;
    }

    .address {
      align-self: center;
      font-size: clamp(1.25rem, 6.6vw, 2rem);
    }

    .actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      width: 100%;
      max-width: 22rem;

      button,
      a {
        padding-block: 0.7rem;
      }

      .copy {
        grid-column: 1 / -1;
      }
    }
  }
</style>
