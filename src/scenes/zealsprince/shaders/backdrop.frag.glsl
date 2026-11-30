uniform float uTime;
uniform float uAspect;
uniform float uAmount;
uniform float uSpread;
uniform vec3 uBase;

#ifdef VEIL
  uniform float uVeil;
#endif
uniform vec3 uHues[HUES];

varying vec2 vUv;

#include ./chunks/noise.glsl;

void main() {
  // Larger shapes further down the page, so behind text the colour
  // reads as broad soft washes rather than detail
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) / uSpread;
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

  // The veil is this same backdrop drawn over the specimen, fading off it
  #ifdef VEIL
    gl_FragColor = vec4(colour, uVeil);
  #else
    gl_FragColor = vec4(colour, 1.0);
  #endif
}
