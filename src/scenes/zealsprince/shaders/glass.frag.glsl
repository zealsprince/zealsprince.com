uniform sampler2D tDiffuse;
uniform float uTime;
uniform float uAspect;
uniform float uLens;
uniform float uFringe;
uniform float uRim;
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
uniform float uMaxBend;
uniform vec2 uClear;
uniform float uClearRadius;
uniform float uClearBand;
uniform float uLayout;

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

float blob(vec2 p, vec2 centre, float radius) {
  vec2 d = (p - centre) / radius;

  return exp(-dot(d, d));
}

float field(vec2 p) {
  float t = uTime;
  float f = 0.0;

  f += blob(p, vec2(-0.55 + 0.18 * sin(t * 1.1), 0.22 + 0.12 * cos(t * 0.9)), 0.42);
  f += blob(p, vec2(0.62 + 0.14 * cos(t * 0.7), -0.18 + 0.16 * sin(t * 1.3)), 0.36);
  f += blob(p, vec2(0.15 * sin(t * 0.5 + 1.0), 0.42 + 0.08 * cos(t * 1.7)), 0.24);
  f += blob(p, vec2(-0.2 + 0.22 * cos(t * 0.8 + 2.0), -0.4 + 0.1 * sin(t * 0.6)), 0.3);

  // The ribbon, a wave sweeping across the middle
  float y = p.y - 0.16 * sin(p.x * 1.6 + t * 1.4) - 0.05;
  f += 0.75 * exp(-(y * y) / 0.0121) * smoothstep(1.3, 0.2, abs(p.x));

  return f;
}

// Screen space to the space the layout was drawn in. Wide screens
// stretch it sideways, portrait ones lay it along the vertical, so the
// lenses go out to the sides rather than piling into the middle.
vec2 arrange(vec2 p) {
  if (uAspect >= 1.0)
    return vec2(p.x / max(1.0, uAspect / uLayout), p.y);

  return vec2(p.y * uLayout, p.x / uAspect);
}

// Nothing outside the glass, a dome inside it
float thick(vec2 p) {
  return smoothstep(0.42, 0.95, field(arrange(p)));
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float e = 0.004;

  float h = thick(p);
  vec2 slope = vec2(
    thick(p + vec2(e, 0.0)) - thick(p - vec2(e, 0.0)),
    thick(p + vec2(0.0, e)) - thick(p - vec2(0.0, e))
  ) / (2.0 * e);

  // Toward the thicker glass, which is what a lens does. Capped, so no
  // pixel is dragged far, and faded to nothing over the specimen.
  vec2 bend = -slope * uLens / vec2(uAspect, 1.0);
  float reach = length(bend);

  if (reach > uMaxBend)
    bend *= uMaxBend / reach;

  float clear = smoothstep(uClearRadius, uClearRadius + uClearBand, length(p - uClear));
  bend *= clear;

  // Each colour bends a little differently, so edges fringe
  vec3 colour = vec3(
    texture2D(tDiffuse, vUv + bend * (1.0 - uFringe)).r,
    texture2D(tDiffuse, vUv + bend).g,
    texture2D(tDiffuse, vUv + bend * (1.0 + uFringe)).b
  );

  // The rim catches the light on the side that faces it, by lifting
  // the colour already there
  float steep = smoothstep(1.8, 5.5, length(slope)) * clear;
  float lit = 0.5 + 0.5 * dot(normalize(slope + 1e-5), normalize(vec2(0.6, -0.8)));
  // On the cream page light cannot add, so the rim darkens instead
  float lightSign = 1.0 - 2.0 * uInvert;
  colour *= max(1.0 + lightSign * steep * lit * lit * lit * uRim, 0.0);

  // The flare sits behind the glass, so the lenses bend it too. On the
  // cream page it is printed as soft ink in the visit's colour instead
  // of added light.
  vec2 flareAt = p + bend * vec2(uAspect, 1.0);
  vec3 flareLight = flare(flareAt, uFlareAt);

  // A second, smaller light opposite it, in the visit's colour and with no
  // ghosts of its own
  flareLight += uFillColour * dot(lamp(flareAt - uFill.xy), vec3(0.4)) * uFill.z;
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
