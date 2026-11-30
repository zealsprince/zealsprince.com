import type { Kit } from '$/lib/kits'
import Bridge from './Bridge.svelte'
import Cells from './Cells.svelte'
import Fleet from './Fleet.svelte'
import Ledger from './Ledger.svelte'
import Orbit from './Orbit.svelte'
import Rings from './Rings.svelte'
import Stack from './Stack.svelte'
import Stage from './Stage.svelte'
import './kit.scss'

const kit: Kit = {
  stage: Stage,
  blocks: {
    'hivecom-bridge': Bridge,
    'hivecom-fleet': Fleet,
    'hivecom-cells': Cells,
    'hivecom-stack': Stack,
    'hivecom-ledger': Ledger,
    'hivecom-rings': Rings,
    'hivecom-orbit': Orbit,
  },
}

export default kit
