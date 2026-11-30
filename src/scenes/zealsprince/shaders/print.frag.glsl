uniform sampler2D tDiffuse;
uniform vec2 uResolution;
uniform float uPixel;
uniform float uSpread;
uniform float uGamma;
uniform float uKeep;
uniform float uMix;
uniform vec3 uInks[INKS];

varying vec2 vUv;

#include ./chunks/bayer.glsl;

vec3 ink(float index) {
  vec3 colour = uInks[0];

  for (int i = 1; i < INKS; i++)
    colour = mix(colour, uInks[i], step(float(i) - 0.5, index));

  return colour;
}

void main() {
  // Every screen pixel inside a printed pixel reads the same spot
  vec2 cell = floor(gl_FragCoord.xy / uPixel);
  vec3 scene = texture2D(tDiffuse, (cell + 0.5) * uPixel / uResolution).rgb;

  float tone = pow(clamp(dot(scene, vec3(0.299, 0.587, 0.114)), 0.0, 1.0), uGamma);
  float steps = float(INKS - 1);

  // The pattern nudges the tone up or down before it is rounded to an ink
  float index = clamp(floor(tone * steps + (bayer8(cell) - 0.5) * uSpread + 0.5), 0.0, steps);
  vec3 printed = ink(index);

  // A little of what the scene's colour was survives in the ink
  vec3 tint = scene / max(dot(scene, vec3(0.299, 0.587, 0.114)), 0.02);
  printed = mix(printed, printed * clamp(tint, 0.0, 2.0), uKeep);

  gl_FragColor = vec4(mix(texture2D(tDiffuse, vUv).rgb, printed, uMix), 1.0);
}
