uniform float uTime;
uniform float uAspect;
uniform vec2 uFrame;
uniform float uAmount;
uniform float uSpread;
uniform vec3 uBase;
uniform float uGlass;
uniform float uLens;
uniform float uMaxBend;
uniform float uFringe;
uniform float uRim;
uniform float uBody;
uniform vec3 uEdge;
uniform float uInvert;

#ifdef VEIL
  uniform float uVeil;
#endif
uniform vec3 uHues[HUES];

varying vec2 vUv;

#include ./chunks/noise.glsl;
#include ./chunks/lenses.glsl;

// The page colour pushed toward the visit's hues, at a spot in view heights
vec3 wash(vec2 at) {
  // Larger shapes further down the page, so behind text the colour
  // reads as broad soft washes rather than detail
  vec2 p = at / uSpread;
  float t = uTime;

  // Warp the plane by its own noise, so the colours fold over each
  // other instead of sliding past as flat clouds
  vec2 q = p * 1.1 + 0.6 * vec2(fbm(p * 1.3 + vec2(t, 0.0)), fbm(p * 1.3 + vec2(4.2, -t)));

  float a = fbm(q + vec2(0.0, t * 1.3));
  float b = fbm(q * 1.4 + vec2(7.1, -t));
  float c = fbm(q * 0.8 + vec2(-3.3, t * 0.7));
  float d = fbm(q * 2.0 + vec2(11.0, t));

  vec3 colour = uBase;
  colour = mix(colour, uHues[0], smoothstep(0.50, 0.78, a) * uAmount);
  colour = mix(colour, uHues[1], smoothstep(0.54, 0.80, b) * uAmount);
  colour = mix(colour, uHues[2], smoothstep(0.52, 0.82, c) * uAmount * 0.9);
  colour = mix(colour, uHues[3], smoothstep(0.63, 0.85, d) * uAmount * 0.6);

  return colour;
}

void main() {
  // In screen heights from the middle of the hero's screen. The canvas can
  // be several screens tall, with the hero in the top one.
  vec2 p = vec2((vUv.x - 0.5) * uAspect, (vUv.y - uFrame.y) * uFrame.x);

  // The lenses are a height field, soft blobs and one ribbon drifting
  // about. They are part of the backdrop, so they bend the washes and
  // nothing drawn in front of them.
  float e = 0.004;
  float h = thick(p) * uGlass;
  vec2 slope = vec2(
    thick(p + vec2(e, 0.0)) - thick(p - vec2(e, 0.0)),
    thick(p + vec2(0.0, e)) - thick(p - vec2(0.0, e))
  ) / (2.0 * e) * uGlass;

  // Toward the thicker glass, which is what a lens does. Capped, so no
  // spot is dragged far.
  vec2 bend = -slope * uLens;
  float reach = length(bend);

  if (reach > uMaxBend)
    bend *= uMaxBend / reach;

  vec3 colour;

  // Each colour bends a little differently, so edges fringe. Three washes
  // only where there is a bend to split.
  if (reach > 1e-4) {
    colour = vec3(
      wash(p + bend * (1.0 - uFringe)).r,
      wash(p + bend).g,
      wash(p + bend * (1.0 + uFringe)).b
    );
  }
  else {
    colour = wash(p);
  }

  // On the cream page light cannot add, so the glass darkens instead
  float lightSign = 1.0 - 2.0 * uInvert;

  // The body of a lens holds a little light of its own, which is what
  // makes its shape out against a flat stretch of page
  colour = colour * max(1.0 + lightSign * h * uBody, 0.0) + uEdge * h * uBody;

  // The rim catches the light on the side that faces it
  float steep = smoothstep(1.8, 5.5, length(slope));
  float lit = 0.5 + 0.5 * dot(normalize(slope + 1e-5), normalize(vec2(0.6, -0.8)));
  float caught = steep * lit * lit * lit * uRim;
  colour = colour * max(1.0 + lightSign * caught, 0.0) + uEdge * caught;

  // The veil is this same backdrop drawn over the specimen, fading off it
  #ifdef VEIL
    gl_FragColor = vec4(colour, uVeil);
  #else
    gl_FragColor = vec4(colour, 1.0);
  #endif
}
