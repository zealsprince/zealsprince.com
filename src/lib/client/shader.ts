/**
 * One fragment shader over a full-screen quad, on its own WebGL context.
 *
 * A page backdrop is a single pass over two triangles: no scene graph, no
 * lighting, nothing to traverse. This holds the plumbing that comes with
 * that, sizing, the frame loop, and the browser reclaiming the context, and
 * leaves the shader's own uniforms to the caller.
 *
 * `u_resolution` (backing-store pixels) and `u_time` (seconds since mount)
 * are set for every draw. Everything else goes through the `frame` callback.
 */

const VERT = `
attribute vec2 a_position;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

/** Uniform writer handed to `frame`. Locations are looked up once and kept. */
export interface Uniforms {
  f: (name: string, x: number) => void
  v2: (name: string, x: number, y: number) => void
  v3: (name: string, x: number, y: number, z: number) => void
  v4: (name: string, x: number, y: number, z: number, w: number) => void
}

export interface QuadOptions {
  /** The fragment shader source */
  frag: string
  /**
   * Backing store scale on top of the device pixel ratio. A soft backdrop
   * reads the same at well under screen resolution and costs a fraction of
   * the fill, so it is worth turning down. A function is read on every
   * resize, for a caller whose quality tier can move under it.
   */
  scale?: number | (() => number)
  /** Cap on the device pixel ratio, before `scale` */
  maxDpr?: number
  /**
   * Called before every draw, to set the shader's own uniforms. `u_time` and
   * `u_resolution` are already set when it runs, so a caller that keeps its
   * own clock can write `u_time` again here.
   */
  frame?: (uniforms: Uniforms, time: number) => void
  /** Draw once and stop. `redraw` is then the only thing that paints. */
  still?: boolean
  /** Mount with the loop parked. One frame is drawn, then nothing until `setPaused(false)`. */
  paused?: boolean
}

export interface Quad {
  /** True once the context and program are up. False means no WebGL. */
  readonly live: boolean
  /** Paint one frame, for a still backdrop whose inputs changed */
  redraw: () => void
  /** Re-read the scale and size the backing store to the element again */
  resize: () => void
  /** Parks the loop. Time stops with it, so resuming continues rather than jumping. */
  setPaused: (paused: boolean) => void
  destroy: () => void
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)

  if (!shader)
    return null

  gl.shaderSource(shader, source)
  gl.compileShader(shader)

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Shader compile failed:', gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)

    return null
  }

  return shader
}

function link(gl: WebGLRenderingContext, frag: string) {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT)
  const fs = compile(gl, gl.FRAGMENT_SHADER, frag)

  if (!vs || !fs)
    return null

  const program = gl.createProgram()

  if (!program)
    return null

  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program link failed:', gl.getProgramInfoLog(program))
    gl.deleteProgram(program)

    return null
  }

  return program
}

export function mountQuad(canvas: HTMLCanvasElement, options: QuadOptions): Quad {
  const scale = options.scale ?? 1
  const maxDpr = options.maxDpr ?? 2

  let gl: WebGLRenderingContext | null = null
  let program: WebGLProgram | null = null
  let buffer: WebGLBuffer | null = null
  let raf = 0
  let paused = options.paused ?? false

  // Seconds drawn so far. Accumulated rather than taken from a start stamp,
  // so a pause or a context loss doesn't jump the shader's phase.
  let time = 0
  let last = 0

  const locations = new Map<string, WebGLUniformLocation | null>()

  function location(name: string) {
    if (!locations.has(name))
      locations.set(name, gl && program ? gl.getUniformLocation(program, name) : null)

    return locations.get(name) ?? null
  }

  const uniforms: Uniforms = {
    f: (name, x) => gl?.uniform1f(location(name), x),
    v2: (name, x, y) => gl?.uniform2f(location(name), x, y),
    v3: (name, x, y, z) => gl?.uniform3f(location(name), x, y, z),
    v4: (name, x, y, z, w) => gl?.uniform4f(location(name), x, y, z, w),
  }

  function draw() {
    if (!gl || !program)
      return

    uniforms.f('u_time', time)
    uniforms.v2('u_resolution', canvas.width, canvas.height)
    options.frame?.(uniforms, time)

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  function resize() {
    if (!gl)
      return

    const box = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * (typeof scale === 'function' ? scale() : scale)
    const width = Math.max(1, Math.round(box.width * dpr))
    const height = Math.max(1, Math.round(box.height * dpr))

    if (canvas.width === width && canvas.height === height)
      return

    canvas.width = width
    canvas.height = height
    gl.viewport(0, 0, width, height)

    // Resizing the backing store clears it, and waiting for the next frame to
    // repaint leaves a blank one in between. A run of resizes, a phone's
    // toolbar sliding away for one, turns that into visible flicker.
    draw()
  }

  function render(now: number) {
    if (!last)
      last = now

    time += (now - last) / 1000
    last = now

    draw()
    raf = requestAnimationFrame(render)
  }

  function start() {
    if (raf || paused || !gl)
      return

    last = 0
    raf = requestAnimationFrame(render)
  }

  function stop() {
    cancelAnimationFrame(raf)
    raf = 0
  }

  function init() {
    gl = canvas.getContext('webgl', { premultipliedAlpha: false, antialias: false })

    if (!gl)
      return false

    locations.clear()
    program = link(gl, options.frag)
    buffer = gl.createBuffer()

    if (!program || !buffer)
      return false

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

    // One program, one buffer, and nothing else draws on this context: the
    // vertex state is bound here once instead of every frame.
    gl.useProgram(program)

    const position = gl.getAttribLocation(program, 'a_position')

    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

    resize()

    // A parked or still mount still gets its one frame, so the backdrop is
    // there rather than blank
    if (options.still || paused)
      draw()
    else
      start()

    return true
  }

  // The browser reclaims WebGL contexts under pressure. Without this the
  // backdrop silently goes blank and never comes back.
  function onLost(event: Event) {
    event.preventDefault()
    stop()
  }

  function onRestored() {
    init()
  }

  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)

  const live = init()

  // The element's own resize and the window's don't fully overlap: moving the
  // window to another display changes the pixel ratio without changing layout.
  const observer = new ResizeObserver(resize)

  observer.observe(canvas)
  window.addEventListener('resize', resize)

  return {
    live,

    redraw: draw,

    resize,

    setPaused(next: boolean) {
      paused = next

      if (paused)
        stop()
      else if (!options.still)
        start()
    },

    destroy() {
      stop()
      observer.disconnect()
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)

      if (gl && buffer)
        gl.deleteBuffer(buffer)

      if (gl && program)
        gl.deleteProgram(program)

      gl = null
      program = null
      buffer = null
      locations.clear()
    },
  }
}
