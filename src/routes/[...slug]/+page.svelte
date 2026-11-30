<script lang="ts">
  import type { PageData } from '$types/Content'
  import Main from '$/components/Main.svelte'
  import { editorRequested } from '$/lib/client/editor'
  import { page } from '$app/state'

  const { data }: { data: PageData } = $props()

  const editor = editorRequested(page.url)
</script>

<Main {data} {editor} />
