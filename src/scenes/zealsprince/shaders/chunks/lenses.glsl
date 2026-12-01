uniform float uLensTime;
uniform float uLayout;

float blob(vec2 p, vec2 centre, float radius) {
  vec2 d = (p - centre) / radius;

  return exp(-dot(d, d));
}

float field(vec2 p) {
  float t = uLensTime;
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
