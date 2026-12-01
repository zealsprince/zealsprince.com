<script lang="ts">
  import { SITE_AUTHOR, SITE_LINKS, SITE_NAME } from '$/lib/site'
  import Links from './Links.svelte'
</script>

<!--
  The same on every page. A page's own links sit under its hero, and by the
  end of it the question is where to find me, which has one answer.

  No year. A bare year is not a copyright notice, it is just a date sitting
  there, and the page already carries a real one in its metadata.
-->
<footer class="footer">
  <div class="shell inner">
    <p class="brand">
      <span class="name">{SITE_NAME}</span>
      <span class="sep">&middot;</span>
      <span class="meta">{SITE_AUTHOR}</span>
    </p>

    <Links links={SITE_LINKS} inline labelled />
  </div>
</footer>

<style lang="scss">
  @use "@/vars.scss" as vars;

  .footer {
    width: 100%;
    border-top: 1px solid var(--color-secondary);
    padding-block: var(--space-md);
    margin-top: var(--space-2xl);
    font-family: var(--font-shell);
  }

  .inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-sm) var(--space-lg);
  }

  // The links wrap onto a second line before they crowd the name
  .inner :global(.social-links) {
    justify-content: flex-end;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: var(--space-2xs);
    margin: 0;
    font-size: 0.8rem;
    white-space: nowrap;
  }

  .name {
    color: var(--color-primary);
    text-transform: uppercase;
    letter-spacing: 0.12em;
  }

  .sep,
  .meta {
    color: var(--color-text);
    opacity: 0.6;
  }

  @media (max-width: vars.$breakpoint-md) {
    .inner {
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-sm);
    }

    .inner :global(.social-links) {
      justify-content: flex-start;
    }
  }
</style>
