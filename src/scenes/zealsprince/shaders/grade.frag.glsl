uniform sampler2D tDiffuse;
uniform float uTime;
uniform float uAspect;
uniform vec2 uFrame;
uniform float uGrain;
uniform float uMid;
uniform float uContrast;
uniform float uSaturation;
uniform vec2 uFlareAt;
uniform float uFlare;
uniform vec3 uFill;
uniform vec3 uFillColour;
uniform float uHueTurn;
uniform float uInvert;
uniform vec3 uInk;

varying vec2 vUv;

#include ./chunks/hash.glsl;

vec3 spectrum(float t) {
  return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}

// A light source seen through the lens, `d` away: its core, its streak
// and six faint blades of iris
vec3 lamp(vec2 d) {
  float r = length(d);

  vec3 light = vec3(1.0, 0.86, 0.62) * (0.0022 / (r * r + 0.0012));
  light += vec3(0.62, 0.78, 1.0) * (0.0035 / (abs(d.y) * 26.0 + 0.012)) * exp(-abs(d.x) * 1.7);

  float blades = pow(abs(cos(atan(d.y, d.x) * 3.0)), 24.0);
  light += vec3(1.0, 0.9, 0.75) * blades * 0.012 / (r * 6.0 + 0.2);

  return light;
}

// The main light and the ghosts of it that line up through the centre of
// the lens. Their colours turn with the visit's hue, so they are not the
// same blue and green disc every time.
vec3 flare(vec2 p, vec2 source) {
  vec3 light = lamp(p - source);

  for (int i = 0; i < 5; i++) {
    float k = float(i);
    vec2 ghost = -source * (0.35 + k * 0.38);
    float size = 0.035 + 0.03 * mod(k * 1.7, 2.0);
    float disc = smoothstep(size, size * 0.72, length(p - ghost));
    float edge = smoothstep(size, size * 0.9, length(p - ghost)) - smoothstep(size * 0.9, size * 0.8, length(p - ghost));

    light += spectrum(k * 0.21 + 0.1 + uHueTurn) * (disc * 0.035 + max(edge, 0.0) * 0.05);
  }

  return light;
}

void main() {
  vec2 p = vec2((vUv.x - 0.5) * uAspect, (vUv.y - uFrame.y) * uFrame.x);
  vec3 colour = texture2D(tDiffuse, vUv).rgb;

  // The flare is in the camera's lens, over everything. On the cream page
  // it is printed as soft ink in the visit's colour instead of added light.
  vec3 flareLight = flare(p, uFlareAt);

  // A second, smaller light opposite it, in the visit's colour and with no
  // ghosts of its own
  flareLight += uFillColour * dot(lamp(p - uFill.xy), vec3(0.4)) * uFill.z;
  flareLight *= uFlare * uMid * 9.0;
  float inkMark = clamp(dot(flareLight, vec3(0.333)) / max(uMid, 1e-3), 0.0, 0.8);

  colour = mix(colour + flareLight, mix(colour, colour * uInk, inkMark), uInvert);

  // Grade: contrast about the page's brightness, then saturation
  colour = pow(max(colour, 0.0) / uMid, vec3(uContrast)) * uMid;
  float luma = dot(colour, vec3(0.2126, 0.7152, 0.0722));
  colour = max(mix(vec3(luma), colour, uSaturation), 0.0);

  // Grain, scaled with the picture so it shows on dark and on cream
  float n = hash(gl_FragCoord.xy + fract(uTime * 7.0) * 91.7) - 0.5;
  colour *= 1.0 + n * uGrain;

  gl_FragColor = vec4(max(colour, 0.0), 1.0);
}
