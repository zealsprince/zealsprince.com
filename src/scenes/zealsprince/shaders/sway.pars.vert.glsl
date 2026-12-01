uniform float uRimY;
uniform vec4 uHang;
uniform vec2 uFlutter;
uniform vec4 uLean;
uniform vec4 uGlass;

#include ./chunks/wind.glsl;

// How far a point on something hanging off the rim swings, by how far below
// the rim it is. The length above it turns as one about the rim, so the
// point goes sideways and comes up a little, and a stem and the leaves on
// it, asked at the same spot, get the same answer and stay joined.
vec3 hangAt(vec3 at) {
  float drop = uRimY - at.y;

  if (drop <= 0.0)
    return vec3(0.0);

  vec2 outward = normalize(at.xz);
  vec2 along = vec2(-outward.y, outward.x);

  // The wind reaches the end of a vine a moment after its top, which is
  // what makes it ripple instead of swinging stiff
  vec2 push = windAt(at.xz, atan(at.z, at.x) * 5.0, uWindTime - drop * uHang.y) * uHang.x + turnAt(at.xz) * uHang.z;

  // The rock is behind it, so it only ever swings sideways or away
  vec2 tilt = along * dot(push, along) + outward * max(0.0, dot(push, outward));
  float angle = min(length(tilt), uHang.w);

  if (angle < 1e-4)
    return vec3(0.0);

  tilt /= length(tilt);

  return vec3(tilt.x * sin(angle), 1.0 - cos(angle), tilt.y * sin(angle)) * drop;
}

// How far a point on something standing up off the crown leans, by how far
// above the rim it is. Everything below it turns as one about the rim, the
// same as a vine does hanging the other way, so a stem, its leaves and the
// head on its end, each asked at the spot they meet, stay joined.
vec3 leanAt(vec3 at) {
  float rise = at.y - uRimY;

  if (rise <= 0.0)
    return vec3(0.0);

  // No wind gets inside the main crystal, so what grows up through it
  // holds still until it clears the glass
  float taper = at.y > uGlass.y ? max(uGlass.w, 1.0 - (at.y - uGlass.y) / uGlass.z) : 1.0;
  float open = smoothstep(0.8, 1.1, length(at.xz) / (uGlass.x * taper));

  // A gust reaches the head a moment after the foot
  vec2 push = windAt(at.xz, 0.0, uWindTime - rise * uLean.y) * uLean.x + turnAt(at.xz) * uLean.z;
  float angle = min(length(push), uLean.w) * open;

  if (angle < 1e-4)
    return vec3(0.0);

  push /= length(push);

  return vec3(push.x * sin(angle), cos(angle) - 1.0, push.y * sin(angle)) * rise;
}
