uniform vec3 uColor;

varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;

  if (d > 1.0)
    discard;

  // A small hot core inside a halo that falls off to nothing at the edge
  float halo = (1.0 - d) * (1.0 - d);
  float core = smoothstep(0.3, 0.0, d);

  gl_FragColor = vec4(uColor, (halo * 0.6 + core * 0.8) * vAlpha);

  #include <colorspace_fragment>
}
