uniform float uRimY;
uniform vec4 uHang;
uniform vec2 uFlutter;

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
