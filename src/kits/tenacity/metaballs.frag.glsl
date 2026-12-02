// The gradient blobs CTRL drew behind its sign-up and home pages, as real
// metaballs: six emitters on slow orbits, summed into one scalar field and
// thresholded, so they stretch towards each other and merge instead of
// passing as separate shapes.
//
// Colours come in from the kit's own --tn-* tokens, one per emitter.

#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 u_resolution;
uniform float u_time;

uniform vec3 u_pink;
uniform vec3 u_purple;
uniform vec3 u_violet;
uniform vec3 u_blue;
uniform vec3 u_cyan;
uniform vec3 u_magenta;

// One turn of the slowest orbit is around a minute, so nothing on the page
// ever looks like it is animating at you
const float TIME_SCALE = 0.1;

// Where the surface sits in the field, and how far either side of it the
// edge takes to resolve. An emitter's own radius is where the field reads 1.
// CTRL's blobs had a clean edge, so this one resolves over a short way.
const float THRESHOLD = 1.0;
const float SOFT = 0.22;

// A little of the field below the surface still carries colour, which reads
// as the halo a saturated shape throws on a dark page. More than this and
// the whole hero washes out.
const float WASH_FROM = 0.62;
const float WASH = 0.12;

// How hard the noise bends the space the field is sampled in. Enough that an
// edge is never a clean circle, not enough to read as a wobble.
const float WARP = 0.05;
const float WARP_FREQ = 2.2;
const float WARP_TIME = 0.35;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);

  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Where an emitter is this moment: its home, plus its own slow ellipse.
vec2 orbit(vec2 home, vec2 radius, vec2 rate, float phase) {
  return home + radius * vec2(sin(u_time * TIME_SCALE * rate.x + phase), cos(u_time * TIME_SCALE * rate.y + phase * 1.7));
}

// Adds one emitter to the field. The unit vector carries the aspect
// correction, so a blob stays a circle and keeps its size whichever way
// round the hero is.
void emit(vec2 p, vec2 unit, vec2 centre, float radius, vec3 tint, inout float field, inout vec3 colour) {
  vec2 d = (p - centre) * unit;
  float weight = (radius * radius) / max(dot(d, d), 1e-5);

  field += weight;
  colour += weight * tint;
}

void main() {
  // Fractions of the hero box, y up, so the placement below reads the way the
  // stylesheet's old top and left percentages did
  vec2 uv = gl_FragCoord.xy / u_resolution;

  // Distances in units of the shorter side. Landscape measures in heights,
  // a phone in widths.
  float aspect = u_resolution.x / u_resolution.y;
  vec2 unit = aspect > 1.0 ? vec2(aspect, 1.0) : vec2(1.0, 1.0 / aspect);

  // Bend the space before sampling, so the surface is never a clean arc
  float phase = u_time * TIME_SCALE * WARP_TIME;
  vec2 warp = vec2(
    noise(uv * WARP_FREQ + phase) - 0.5,
    noise(uv * WARP_FREQ * 1.3 - phase) - 0.5
  );
  vec2 p = uv + warp * WARP;

  float field = 0.0;
  vec3 colour = vec3(0.0);

  // The cool mass top right, as on CTRL's home page
  emit(p, unit, orbit(vec2(0.78, 0.80), vec2(0.07, 0.05), vec2(1.0, 0.8), 0.0), 0.30, u_blue, field, colour);
  emit(p, unit, orbit(vec2(0.60, 0.62), vec2(0.11, 0.08), vec2(0.7, 1.1), 2.1), 0.13, u_cyan, field, colour);

  // The warm mass bottom left
  emit(p, unit, orbit(vec2(0.17, 0.22), vec2(0.06, 0.06), vec2(0.9, 1.3), 1.2), 0.17, u_pink, field, colour);
  emit(p, unit, orbit(vec2(0.26, 0.26), vec2(0.09, 0.08), vec2(1.2, 0.6), 4.0), 0.17, u_purple, field, colour);

  // The small one that was up near the title, and the one that wanders the
  // middle and hands the two masses to each other
  emit(p, unit, orbit(vec2(0.30, 0.86), vec2(0.08, 0.05), vec2(1.5, 1.0), 3.1), 0.07, u_magenta, field, colour);
  emit(p, unit, orbit(vec2(0.45, 0.46), vec2(0.18, 0.15), vec2(0.5, 0.7), 5.3), 0.12, u_violet, field, colour);

  colour /= max(field, 1e-5);

  float body = smoothstep(THRESHOLD - SOFT, THRESHOLD + SOFT, field);
  float wash = smoothstep(WASH_FROM, THRESHOLD, field) * WASH;
  float alpha = clamp(body + wash * (1.0 - body), 0.0, 1.0);

  // The core runs a little hotter than the skirt, the way a gradient blob
  // does where two of them overlap
  colour *= 0.88 + 0.22 * body;

  // A gradient this wide bands on an 8 bit display, so break the last step up
  float dither = (hash(gl_FragCoord.xy) - 0.5) / 255.0;

  gl_FragColor = vec4(colour + dither, alpha);
}
