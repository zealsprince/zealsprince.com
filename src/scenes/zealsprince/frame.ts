import type { SceneProps } from '$/types/Scene'
import type { Group, Mesh, PerspectiveCamera, PointLight, WebGLRenderer } from 'three'
import type { Backdrop } from './backdrop'
import type { Materials } from './materials'
import type { Post } from './post/composer'
import type { Meshes, Parts } from './specimen'
import type { Look } from './theme'
import { frame, take, turn, view } from '$/kits/me/crystal.svelte'
import { clamp, lerp } from '$/lib/client/math'
import { Parallax } from '$/lib/client/parallax.svelte'
import { Vector2, Vector3 } from 'three'
import { backdrop as backdropDials, byTheme, crystal as crystalDials, glass as glassDials, lights, print as printDials, stage } from './controls.svelte'
import { animateGarden } from './geometry/garden'
import { placeGlints } from './geometry/glints'
import { createSwing } from './swing'

// What the frame loop moves. The component binds these from the markup, so
// they are read fresh every frame.
export interface Refs {
  camera?: PerspectiveCamera
  rig?: Group
  spinner?: Group
  specimen?: Group
  lantern?: PointLight
  crystalMeshes: (Mesh | undefined)[]
  gardenMeshes: (Mesh | undefined)[]
  hangerMeshes: (Mesh | undefined)[]
}

interface Context {
  refs: Refs
  parts: Parts
  meshes: Meshes
  materials: Materials
  backdrop: Backdrop
  look: Look
  renderer: WebGLRenderer
  reduced: boolean
  invalidate: () => void
  size: () => { width: number, height: number }
  getProps: () => SceneProps
  getPost: () => Post | undefined
  isShown: () => boolean
}

// One step of the scene per animation frame: fit the rig to the stage, turn
// the crystal, blow the grass, slide the backdrop, and decide whether this
// frame needs drawing at all
export function createFrame(context: Context) {
  const { refs, parts, meshes, materials, backdrop, look, renderer, reduced, invalidate, size, getProps, getPost, isShown } = context

  const parallax = new Parallax()
  const glints = parts.glints.glints
  const backdropMaterial = backdrop.material
  const windUniforms = materials.wind
  const swing = createSwing(windUniforms)
  const moteMaterial = materials.motes
  const keyView = materials.keyView
  const keyDirection = new Vector3()

  const animated = {
    hangers: parts.island.hangers,
    hangerMeshes: refs.hangerMeshes,
    garden: parts.garden.garden,
    gardenMeshes: refs.gardenMeshes,
    drifting: parts.garden.drifting,
    driftMesh: meshes.driftMesh,
    motes: parts.garden.motes,
    moteGeometry: parts.garden.moteGeometry,
    moteMaterial,
  }

  // Seconds of motion so far. Frozen under reduced motion.
  let time = 0

  // The specimen stays hidden behind the backdrop until its shaders are
  // compiled, then the veil fades off it
  let ready = false
  let veilFade = 1

  const LANTERN_AT = new Vector3()

  let yaw = 0.6
  let pitch = 0
  let targetYaw = yaw
  let targetPitch = pitch
  let velocity = 0
  let lastSettled = ''
  let sinceDrawn = Infinity
  let sinceBackdrop = Infinity
  let lastProgress = -1
  let backdropClock = 0
  const settledAt = { left: 0, top: 0, width: 0, height: 0, canvasWidth: 0, canvasHeight: 0 }
  const drawingBuffer = new Vector2()
  const framed = { width: 0, height: 0, screens: 0 }

  function fadeVeil(delta: number) {
    if (veilFade <= 0)
      return

    veilFade = Math.max(0, veilFade - delta / stage.fadeIn)
    backdrop.veilMaterial.uniforms.uVeil.value = veilFade * veilFade * (3 - 2 * veilFade)

    if (veilFade === 0)
      backdrop.veil.visible = false
  }

  // The veil fades off the specimen in the viewer. Previewing in the editor
  // the specimen is already showing, so it goes straight to ready.
  function reveal(withVeil = true) {
    ready = true
    lastSettled = ''

    if (withVeil && !reduced) {
      backdrop.veil.visible = true
    }
    else {
      veilFade = 0
      backdrop.veil.visible = false
    }

    invalidate()
  }

  // The veil up and solid, with the specimen drawing behind it and nothing
  // fading yet. For the frames in which it is let in piece by piece.
  function cover() {
    backdrop.veil.visible = true
    invalidate()
  }

  // Put everything the loop moves back where the markup and the builders
  // left it, for the editor to work on
  function rest() {
    const { camera, rig, spinner, specimen, lantern } = refs

    rig?.position.set(0, 0, 0)
    rig?.scale.setScalar(1)
    spinner?.rotation.set(0, 0, 0)
    camera?.position.set(0, 0, stage.cameraZ)
    camera?.rotation.set(0, 0, 0)

    if (lantern && specimen)
      lantern.position.copy(specimen.localToWorld(LANTERN_AT.set(0, 0.2, 0)))

    if (rig)
      rig.visible = isShown()

    for (const glint of glints)
      glint.sprite.visible = false

    backdrop.veil.visible = false
    animateGarden(animated, 0, 1)
    invalidate()
  }

  function step(delta: number) {
    const { camera, rig, spinner, specimen, lantern } = refs

    if (!camera || !rig || !spinner)
      return

    const { width, height } = size()

    // The canvas is one screen tall, or several when it rides the scroll
    // with the hero in its top one. Everything screen-shaped below is
    // measured against that one screen. A phone's toolbar moves innerHeight
    // about, which the rounding takes up.
    const screens = Math.max(1, Math.round(height / Math.max(1, window.innerHeight)))
    const screen = height / screens
    const aspect = width / screen

    if (width !== framed.width || height !== framed.height || screens !== framed.screens) {
      framed.width = width
      framed.height = height
      framed.screens = screens

      // The lens sees the hero's screen as it always did, and the view is
      // widened downward to take in the rest of the canvas
      if (screens > 1)
        camera.setViewOffset(width, screen, 0, 0, width, height)
      else
        camera.clearViewOffset()

      camera.aspect = aspect
      camera.updateProjectionMatrix()

      backdropMaterial.uniforms.uFrame.value.set(screens, 1 - 0.5 / screens)
    }

    const post = getPost()
    const gradePass = post?.grade
    const printPass = post?.print

    // ── Behind the article ──
    // The backdrop's colour and scale follow the scroll, a viewport's worth
    const scrolled = clamp(window.scrollY / Math.max(1, window.innerHeight), 0, 1)
    const progress = scrolled * scrolled * (3 - 2 * scrolled)
    const away = !view.visible

    if (!reduced)
      backdropClock += delta * backdropDials.speed * lerp(1, backdropDials.scrollSlow, progress)

    backdropMaterial.uniforms.uTime.value = backdropClock
    backdropMaterial.uniforms.uAspect.value = aspect
    backdropMaterial.uniforms.uAmount.value = lerp(byTheme(look.mode, backdropDials.amountLight, backdropDials.amountDark), byTheme(look.mode, backdropDials.scrollAmountLight, backdropDials.scrollAmountDark), progress)
    backdropMaterial.uniforms.uSpread.value = lerp(1, backdropDials.scrollSpread, progress)
    backdropMaterial.uniforms.uGlass.value = lerp(1, glassDials.scrollKeep, progress)

    if (printPass)
      printPass.uniforms.uKeep.value = lerp(byTheme(look.mode, printDials.keepLight, printDials.keepDark), byTheme(look.mode, backdropDials.scrollKeepLight, backdropDials.scrollKeepDark), progress)

    // With the specimen out of view it is hidden outright, which also skips
    // the transmission pass, and only the backdrop, grade and print draw,
    // at a low rate
    rig.visible = isShown() && !away

    if (away) {
      for (const glint of glints)
        glint.sprite.visible = false

      if (!reduced)
        time += delta

      sinceBackdrop += delta

      const changed = progress !== lastProgress

      lastProgress = progress

      if (sinceBackdrop < 1 / backdropDials.scrollFps || (reduced && !changed))
        return

      sinceBackdrop = 0

      backdropMaterial.uniforms.uLensTime.value = time * glassDials.speed

      if (gradePass) {
        gradePass.uniforms.uTime.value = time * glassDials.speed
        gradePass.uniforms.uAspect.value = aspect
        gradePass.uniforms.uFrame.value.copy(backdropMaterial.uniforms.uFrame.value)
      }

      invalidate()

      return
    }

    lastProgress = progress

    // World units per CSS pixel on the z = 0 plane, which is where the rig
    // sits, so the stage box maps across exactly
    const perPixel = (2 * stage.cameraZ * Math.tan((stage.fov * Math.PI) / 360)) / screen

    // Centre and fit to where the stage is on the canvas right now. Both
    // boxes are read live: an offset cached at mount goes wrong when the page
    // arrives under the old one fading out. While the canvas rides the scroll
    // with the hero the two move together, so the specimen stays where it is
    // on the canvas and the page's own scrolling carries it.
    const canvas = renderer.domElement.getBoundingClientRect()
    const rect = frame.element?.getBoundingClientRect()
    const box = rect && rect.height
      ? { left: rect.left - canvas.left, top: rect.top - canvas.top, width: rect.width, height: rect.height }
      : { left: 0, top: 0, width, height: screen }
    const centreX = (box.left + box.width / 2 - width / 2) * perPixel
    const centreY = -(box.top + box.height / 2 - screen / 2) * perPixel
    const fit = Math.min(
      (stage.fillHeight * box.height * perPixel) / stage.compositionHeight,
      (stage.fillWidth * box.width * perPixel) / stage.compositionWidth,
    )

    rig.position.set(centreX, centreY, 0)
    rig.scale.setScalar(fit)

    if (!reduced)
      parallax.update(getProps(), width, screen, delta)

    camera.position.set(parallax.x * 0.8, -parallax.y * 0.5, stage.cameraZ)
    camera.lookAt(parallax.x * 0.3, -parallax.y * 0.2, 0)
    camera.updateMatrixWorld()
    keyDirection.set(lights.key.x, lights.key.y, lights.key.z).normalize()
    keyView.value.copy(keyDirection).transformDirection(camera.matrixWorldInverse)

    // Turning. Input moves the target, the crystal eases toward it, and a
    // flick keeps it going for a moment after you let go.
    const input = take()

    targetYaw += input.yaw
    targetPitch = clamp(targetPitch + input.pitch, -0.7, 0.7)

    if (!reduced) {
      if (turn.held) {
        velocity = lerp(velocity, delta ? input.yaw / delta : 0, 0.35)
      }
      else {
        targetYaw += (velocity + stage.idleSpin) * delta
        velocity *= Math.exp(-delta * stage.inertiaDecay)
        targetPitch = lerp(targetPitch, 0, 1 - Math.exp(-delta * 0.6))
      }

      time += delta
    }

    const ease = reduced ? 1 : 1 - Math.exp(-delta * 10)

    yaw = lerp(yaw, targetYaw, ease)
    pitch = lerp(pitch, targetPitch, ease)

    spinner.rotation.set(stage.restPitch + pitch, yaw, 0)

    // What grows on it trails behind the turn and swings on past
    if (!reduced)
      swing.step(yaw, stage.restPitch + pitch, delta)

    // Under reduced motion nothing moves on its own, so only draw when the
    // stage moved, the canvas resized, or someone turned the crystal
    const moved = box.left !== settledAt.left || box.top !== settledAt.top || box.width !== settledAt.width
      || box.height !== settledAt.height || width !== settledAt.canvasWidth || height !== settledAt.canvasHeight

    settledAt.left = box.left
    settledAt.top = box.top
    settledAt.width = box.width
    settledAt.height = box.height
    settledAt.canvasWidth = width
    settledAt.canvasHeight = height

    const still = reduced && !input.yaw && !input.pitch && !moved && lastSettled !== ''

    lastSettled = 'drawn'

    if (still)
      return

    // A fast display still gets at most stage.maxFps frames. Time keeps running
    // above, only the drawing waits.
    sinceDrawn += delta

    if (sinceDrawn < 1 / stage.maxFps - 0.002 && !input.yaw && !input.pitch)
      return

    sinceDrawn = 0

    windUniforms.uWindTime.value = time

    if (printPass) {
      // The canvas is already at print resolution: one texel per printed pixel
      renderer.getDrawingBufferSize(drawingBuffer)
      printPass.uniforms.uPixel.value = 1
      printPass.uniforms.uResolution.value.copy(drawingBuffer)
    }

    backdropMaterial.uniforms.uLensTime.value = time * glassDials.speed

    if (gradePass) {
      gradePass.uniforms.uTime.value = time * glassDials.speed
      gradePass.uniforms.uAspect.value = aspect
      gradePass.uniforms.uFrame.value.copy(backdropMaterial.uniforms.uFrame.value)
    }

    // The lamp lives outside the rig so the light count never changes when
    // the rig shows, which would recompile every lit material on the spot
    if (lantern && specimen)
      lantern.position.copy(specimen.localToWorld(LANTERN_AT.set(0, 0.2, 0)))

    moteMaterial.uniforms.uPixels.value = (height * renderer.getPixelRatio()) / (2 * Math.tan((stage.fov * Math.PI) / 360))

    animateGarden(animated, time, fit)

    if (ready) {
      if (refs.crystalMeshes[0])
        placeGlints(parts.glints.glints, refs.crystalMeshes[0], camera, fit, time, look.mode, reduced, crystalDials, lights.key)

      fadeVeil(delta)
    }

    invalidate()
  }

  return { step, reveal, cover, rest }
}
