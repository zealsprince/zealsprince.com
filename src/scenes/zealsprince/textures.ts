import type { Scene, Texture, WebGLRenderer } from 'three'
import type { Textures } from './materials'
import { PMREMGenerator, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { CENTRE_SHEET, LEAF_SHEET, MOSS_TEXTURE, PETAL_SHEET, ROCK_TEXTURE } from './dials'

// Every texture loads straight away and goes up to the GPU as it arrives, so
// the reveal, which waits on all of them, has nothing left to upload and
// nothing pops in after the canvas fades up. A texture that fails comes back
// undefined and its surface keeps its plain tint.
export function loadTextures(renderer: WebGLRenderer): Promise<Textures> {
  const loader = new TextureLoader()

  const load = (url: string, repeat = false): Promise<Texture | undefined> => loader.loadAsync(url).then((texture) => {
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

    if (repeat) {
      texture.wrapS = RepeatWrapping
      texture.wrapT = RepeatWrapping
    }

    renderer.initTexture(texture)

    return texture
  }).catch(() => undefined)

  return Promise.all([
    load(PETAL_SHEET),
    load(LEAF_SHEET),
    load(CENTRE_SHEET),
    load(ROCK_TEXTURE, true),
    load(MOSS_TEXTURE, true),
  ]).then(([petals, leaves, centres, rock, moss]) => ({ petals, leaves, centres, rock, moss }))
}

export function disposeTextures(textures: Textures) {
  for (const texture of Object.values(textures))
    texture?.dispose()
}

// The cube the room is rendered into, a side. The scene prints at a third
// of the screen, so reflections never show more than this.
const ENVIRONMENT_SIZE = 64

// Transmission needs something to refract and facets need something to
// reflect: a room built in code, no HDR to download. Rendering it into a
// cube map takes a while, so it is done while the geometry builds off the
// thread, when this one has nothing else to do.
export function buildEnvironment(renderer: WebGLRenderer, scene: Scene): Texture {
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const environment = pmrem.fromScene(room, 0.04, 0.1, 100, { size: ENVIRONMENT_SIZE }).texture

  scene.environment = environment
  room.dispose()
  pmrem.dispose()

  return environment
}
