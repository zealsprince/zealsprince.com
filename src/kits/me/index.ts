import type { Kit } from '$/lib/kits'
import Art from './Art.svelte'
import Games from './Games.svelte'
import Letter from './Letter.svelte'
import Stage from './Stage.svelte'
import './kit.scss'

const kit: Kit = {
  stage: Stage,
  // The art section hangs the frontmatter gallery itself
  ownsGallery: true,
  blocks: {
    'me-letter': Letter,
    'me-games': Games,
    'me-art': Art,
  },
}

export default kit
