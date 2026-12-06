// The specimen's geometry is a few hundred milliseconds of arithmetic on a
// phone. A worker does it off the page's thread and hands the buffers over,
// packed the way portable.ts describes, for the scene to unpack.
//
// It starts the moment anything asks. The page's stage asks on mount, which
// is before three.js has been parsed and the canvas made, so by the time the
// scene asks the build is done or well under way. One build a visit: the
// packed result is kept and a return to the page mounts without a worker.

let pending: Promise<unknown> | undefined

export function buildOffThread(): Promise<unknown> {
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const worker = new Worker(new URL('./build.worker.ts', import.meta.url), { type: 'module' })

      const settle = (finish: () => void) => {
        worker.terminate()
        finish()
      }

      worker.onmessage = ({ data }) => settle(() => (data.parts ? resolve(data.parts) : reject(new Error(data.failed))))
      worker.onerror = event => settle(() => reject(new Error(event.message)))
      worker.postMessage(null)
    })

    // A failure is not kept, so the next asker tries again instead of
    // inheriting it
    pending.catch(() => {
      pending = undefined
    })
  }

  return pending
}
