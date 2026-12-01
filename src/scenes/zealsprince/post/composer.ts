import type { Theme } from '$/lib/palettes'
import type { Color, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { HalfFloatType, Vector2, WebGLRenderTarget } from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { bloom as bloomDials, byTheme } from '../controls.svelte'
import { MSAA_SAMPLES } from '../dials'
import { gradeShader } from './grade'
import { printShader } from './print'

// The frame goes scene, bloom, flare and grade, AgX in OutputPass, then the print.
// Transmission still works: RenderPass is a plain render into the target.
export function createComposer(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: Math.min(MSAA_SAMPLES, renderer.capabilities.maxSamples) })
  const composer = new EffectComposer(renderer, target)
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0, 0, 1)
  const grade = new ShaderPass(gradeShader)
  const print = new ShaderPass(printShader)

  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(bloom)
  composer.addPass(grade)
  composer.addPass(new OutputPass())
  composer.addPass(print)

  const sized = { width: 0, height: 0, ratio: 0 }

  function render(width: number, height: number, ratio: number) {
    if (sized.width !== width || sized.height !== height || sized.ratio !== ratio) {
      sized.width = width
      sized.height = height
      sized.ratio = ratio

      composer.setPixelRatio(ratio)
      composer.setSize(width, height)
    }

    composer.render()
  }

  const dispose = () => {
    composer.dispose()
    bloom.dispose()
    grade.dispose()
    print.dispose()
  }

  return { composer, bloom, grade, print, render, dispose }
}

export type Post = ReturnType<typeof createComposer>

// Only what is this many times brighter than the page background blooms
export function tuneBloom(bloom: UnrealBloomPass, mode: Theme, background: Color) {
  const b = background

  bloom.strength = byTheme(mode, bloomDials.strengthLight, bloomDials.strengthDark)
  bloom.radius = byTheme(mode, bloomDials.radiusLight, bloomDials.radiusDark)
  bloom.threshold = Math.max(bloomDials.thresholdMin, (0.2126 * b.r + 0.7152 * b.g + 0.0722 * b.b) * byTheme(mode, bloomDials.aboveLight, bloomDials.aboveDark))
}
