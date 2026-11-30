import { editorRequested } from '$/lib/client/editor'
import { dev } from '$app/environment'

// Studio's StaticState when the page was opened in the editor in dev, a plain
// class everywhere else, so the editor never ships and an ordinary dev page
// load doesn't pull it in either. Studio's vite plugin finds dial classes by
// the literal text `extends StaticState`, which is why the export keeps the name.
export const StaticState: abstract new () => object = dev && editorRequested()
  // eslint-disable-next-line antfu/no-top-level-await -- the base has to exist before the dial classes extend it, and a static import would bundle the editor
  ? (await import('@threlte/studio')).StaticState
  : class {}
