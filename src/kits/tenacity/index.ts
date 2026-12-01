import type { Kit } from '$/lib/kits'
import Pipeline from './Pipeline.svelte'
import Rule from './Rule.svelte'
import Stage from './Stage.svelte'
import Team from './Team.svelte'
import Tour from './Tour.svelte'
import './kit.scss'

const kit: Kit = {
  stage: Stage,
  blocks: {
    'tenacity-tour': Tour,
    'tenacity-pipeline': Pipeline,
    'tenacity-rule': Rule,
    'tenacity-team': Team,
  },
}

export default kit
