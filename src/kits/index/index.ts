import type { Kit } from '$/lib/kits'
import Contact from './Contact.svelte'
import Cv from './Cv.svelte'
import Figures from './Figures.svelte'
import Journey from './Journey.svelte'
import './kit.scss'

const kit: Kit = {
  blocks: {
    'index-figures': Figures,
    'index-journey': Journey,
    'index-contact': Contact,
    'index-cv': Cv,
  },
}

export default kit
