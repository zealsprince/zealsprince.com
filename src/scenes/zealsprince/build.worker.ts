import { buildGeometry } from './geometry/build'
import { pack } from './portable'

// Builds the specimen off the page's thread and posts it back packed. One
// job, started by any message.
globalThis.onmessage = async () => {
  try {
    const transfer = new Set<ArrayBuffer>()
    const parts = pack(await buildGeometry(() => Promise.resolve()), transfer)

    globalThis.postMessage({ parts }, { transfer: [...transfer] })
  }
  catch (error) {
    globalThis.postMessage({ failed: error instanceof Error ? error.message : String(error) })
  }
}
