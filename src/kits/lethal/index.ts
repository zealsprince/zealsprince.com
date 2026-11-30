import type { Kit } from '$/lib/kits'
import Creature from './Creature.svelte'
import Memo from './Memo.svelte'
import Quota from './Quota.svelte'
import Stage from './Stage.svelte'
import Status from './Status.svelte'
import '@fontsource/vt323/400.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/400-italic.css'
import '@fontsource/ibm-plex-mono/600.css'
import './kit.scss'

const kit: Kit = {
  stage: Stage,
  blocks: {
    'lethal-memo': Memo,
    'lethal-quota': Quota,
    'lethal-creature': Creature,
    'lethal-status': Status,
  },
}

export default kit
