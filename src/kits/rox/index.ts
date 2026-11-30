import type { Kit } from '$/lib/kits'
import Architecture from './Architecture.svelte'
import Features from './Features.svelte'
import Lineage from './Lineage.svelte'
import Race from './Race.svelte'
import Reach from './Reach.svelte'
import Stage from './Stage.svelte'
import Workspaces from './Workspaces.svelte'
import './kit.scss'

const kit: Kit = {
  stage: Stage,
  blocks: {
    'rox-race': Race,
    'rox-lineage': Lineage,
    'rox-features': Features,
    'rox-architecture': Architecture,
    'rox-workspaces': Workspaces,
    'rox-reach': Reach,
  },
}

export default kit
