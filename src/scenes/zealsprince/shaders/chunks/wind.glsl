uniform float uWindTime;
uniform float uWindStrength;
uniform vec4 uWaveA;
uniform vec4 uWaveB;
uniform vec3 uGust;
uniform float uSpin;
uniform vec2 uPull;
uniform float uFlare;

// The wind at a spot on the island: two sines crossing at different scale,
// speed and heading, and a gust front passing along the first of them
vec2 windAt(vec2 at, float phase, float time) {
  vec2 headingA = normalize(uWaveA.zw);
  vec2 headingB = normalize(uWaveB.zw);
  float one = sin(dot(at, headingA) * uWaveA.x + time * uWaveA.y + phase * 0.3);
  float two = sin(dot(at, headingB) * uWaveB.x + time * uWaveB.y + phase);
  float front = mod(time, uGust.x) / uGust.x * 6.0 - 3.0 - dot(at, headingA);
  float gust = exp(-(front * front) / (uGust.z * uGust.z)) * uGust.y;

  return (headingA * (one * 0.6 + gust) + headingB * two * 0.4) * uWindStrength;
}

// What the island's own turning does to something growing on it at a spot:
// it trails behind the turn, leans the way the ground tips, and is thrown
// outward by a fast spin. Further from the axis, more of each.
vec2 turnAt(vec2 at) {
  return vec2(-at.y, at.x) * uSpin + at * uFlare + uPull;
}
