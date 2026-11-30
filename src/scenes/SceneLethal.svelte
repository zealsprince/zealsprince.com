<script lang="ts">
  import type { SceneProps } from '$/types/Scene'
  import { createGlowGeometry, createGlowMaterial, updateGlowBlending, updateGlowScale } from '$/lib/client/glow'
  import { randomBetween } from '$/lib/client/math'
  import { prefersReducedMotion } from '$/lib/client/motion'
  import { Parallax } from '$/lib/client/parallax.svelte'
  import { theme } from '$/lib/client/theme.svelte'
  import { T, useTask, useThrelte } from '@threlte/core'
  import { onMount, untrack } from 'svelte'
  import { BufferGeometry, Float32BufferAttribute } from 'three'

  interface Props {
    props: SceneProps
  }

  const { props }: Props = $props()

  const { size, renderer } = useThrelte()

  const FOV = 60

  // A corridor seen from eye level. Wall seams every SEAM units with a light
  // on alternating sides, so the pattern repeats every two seams and the
  // walk forward can wrap on that period without a visible jump.
  const HALF_WIDTH = 2
  const HALF_HEIGHT = 1.5
  const SEAM = 7
  const PERIOD = SEAM * 2
  const LENGTH = SEAM * 12
  const LIGHT_Y = 0.8
  const WALK_SPEED = 0.5

  // Density picked so four or five lights show before the rest sink into it
  const FOG = 0.05

  const reduced = prefersReducedMotion()
  const parallax = new Parallax()

  let time = randomBetween(0, 100)
  let offset = $state(0)

  // The fog has to be the page colour, which lives in a CSS variable the
  // palette tag sets per theme. Re-read on every flip.
  const background = $derived(theme.current && readBackground())

  function readBackground() {
    if (typeof document === 'undefined')
      return '#000000'

    return getComputedStyle(document.documentElement).getPropertyValue('--color-background').trim() || '#000000'
  }

  // Corridor edges plus a rectangular seam ring at every light
  const lines = buildLines()

  function buildLines() {
    const vertices: number[] = []
    const near = PERIOD
    const far = -LENGTH

    for (const x of [-HALF_WIDTH, HALF_WIDTH]) {
      for (const y of [-HALF_HEIGHT, HALF_HEIGHT])
        vertices.push(x, y, near, x, y, far)
    }

    for (let z = near; z >= far; z -= SEAM) {
      vertices.push(-HALF_WIDTH, -HALF_HEIGHT, z, -HALF_WIDTH, HALF_HEIGHT, z)
      vertices.push(HALF_WIDTH, -HALF_HEIGHT, z, HALF_WIDTH, HALF_HEIGHT, z)
      vertices.push(-HALF_WIDTH, -HALF_HEIGHT, z, HALF_WIDTH, -HALF_HEIGHT, z)
      vertices.push(-HALF_WIDTH, HALF_HEIGHT, z, HALF_WIDTH, HALF_HEIGHT, z)
    }

    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))

    return geometry
  }

  type Light = {
    position: [number, number, number]
    side: 1 | -1
    faulty: boolean
    phase: number
  }

  const lights: Light[] = []

  for (let z = PERIOD, k = 0; z >= -LENGTH; z -= SEAM, k++) {
    const side = k % 2 === 0 ? -1 : 1

    lights.push({
      position: [side * (HALF_WIDTH - 0.02), LIGHT_Y, z],
      side,
      // A third of the fixtures are on their way out
      faulty: Math.random() < 0.35,
      phase: randomBetween(0, 100),
    })
  }

  let intensities: number[] = $state(lights.map(() => 1))

  const glowGeometry = createGlowGeometry(lights.length)
  const glowMaterial = createGlowMaterial(untrack(() => props.color), FOG)

  // Glows sit a touch inside the wall so the fixture does not clip them
  function seedGlow() {
    const position = glowGeometry.getAttribute('position')
    const sizes = glowGeometry.getAttribute('aSize')

    lights.forEach((light, i) => {
      const [x, y, z] = light.position

      position.setXYZ(i, x - light.side * 0.05, y, z)
      sizes.setX(i, 1.6)
    })
  }

  seedGlow()

  // Healthy fixtures breathe a little. Faulty ones buzz between a dim state
  // and full, with a beat that never quite repeats.
  function intensity(light: Light, t: number) {
    if (!light.faulty)
      return 0.9 + 0.1 * Math.sin(t * 2 + light.phase)

    const buzz = Math.sin(t * 31 + light.phase) * Math.sin(t * 13.7 + light.phase * 2)

    return buzz > 0.15 ? 1 : 0.3
  }

  $effect(() => {
    glowMaterial.uniforms.uColor.value.set(props.color)
  })

  $effect(() => {
    updateGlowScale(glowMaterial, $size.height, renderer.getPixelRatio(), FOV)
  })

  $effect(() => {
    updateGlowBlending(glowMaterial, theme.current)
  })

  const { start } = useTask('lethal-corridor', (delta) => {
    if (props.editor)
      return

    parallax.update(props, $size.width, $size.height, delta)

    if (!reduced)
      time += delta

    // The corridor slides toward the camera, scrolling walks it faster
    offset = (time * WALK_SPEED + props.scrollY / 120) % PERIOD

    const alphas = glowGeometry.getAttribute('aAlpha')

    intensities = lights.map((light, i) => {
      const value = reduced ? 1 : intensity(light, time)

      alphas.setX(i, value * 0.85)

      return value
    })

    alphas.needsUpdate = true
  })

  onMount(() => {
    if (typeof window !== 'undefined')
      start()
  })

  // Thin red lines sink into a near black page, so they get more weight there
  const lineOpacity = $derived(theme.current === 'dark' ? 0.55 : 0.3)

  const cameraX = $derived(props.editor ? 0 : parallax.x * 0.5)
  const cameraY = $derived(props.editor ? 0 : -parallax.y * 0.3)
</script>

<T.PerspectiveCamera
  makeDefault
  position={[cameraX, cameraY, 0]}
  lookAt={[cameraX * 0.3, cameraY * 0.3, -30]}
  fov={FOV}
/>

<T.FogExp2 attach="fog" args={['#000000', FOG]} color={background} />

<T.Group position.z={offset}>
  <T.LineSegments geometry={lines} frustumCulled={false}>
    <T.LineBasicMaterial color={props.color} transparent opacity={lineOpacity} toneMapped={false} />
  </T.LineSegments>

  {#each lights as light, i (i)}
    <T.Mesh position={light.position} rotation.y={light.side * -Math.PI / 2}>
      <T.PlaneGeometry args={[0.1, 0.3]} />
      <T.MeshBasicMaterial color={props.color} transparent opacity={intensities[i]} toneMapped={false} />
    </T.Mesh>
  {/each}

  <T.Points geometry={glowGeometry} material={glowMaterial} frustumCulled={false} />
</T.Group>
