import type { Kit } from '$/lib/kits'
import Reel from './Reel.svelte'
import Stage from './Stage.svelte'
import Wall from './Wall.svelte'
import './kit.scss'

const kit: Kit = {
  stage: Stage,
  blocks: {
    'catlinman-reel': Reel,
    'catlinman-wall': Wall,
  },
}

export default kit
