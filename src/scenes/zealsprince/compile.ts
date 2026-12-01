import type { Camera, InstancedMesh, Material, Mesh, Object3D, Scene, WebGLRenderer } from 'three'

// Compile every program the scene needs before it is shown, so the first
// visible frame doesn't stop to do it.
//
// Where the browser compiles off the thread (KHR_parallel_shader_compile)
// the whole scene goes in one batch and the driver works through it in
// parallel. Where it doesn't, WebKit for one, a batch is one long block on
// this thread, so the programs go one at a time with the thread handed back
// between them.
export async function precompile(renderer: WebGLRenderer, scene: Scene, camera: Camera, breathe: () => Promise<void>) {
  if (renderer.extensions.has('KHR_parallel_shader_compile')) {
    await renderer.compileAsync(scene, camera)

    return
  }

  // One object for each program: a material compiles differently on an
  // instanced mesh than on a plain one
  const seen = new Set<string>()
  const firsts: Object3D[] = []

  scene.traverse((object) => {
    const material = (object as Mesh).material as Material | Material[] | undefined

    if (!material || Array.isArray(material))
      return

    const key = `${material.uuid}:${(object as InstancedMesh).isInstancedMesh ? 'instanced' : 'plain'}`

    if (seen.has(key))
      return

    seen.add(key)
    firsts.push(object)
  })

  for (const object of firsts) {
    renderer.compile(object, camera, scene)

    await breathe()
  }
}
