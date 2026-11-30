uniform vec3 uColour;
uniform float uOpacity;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = exp(-dot(c, c) * 16.0) * uOpacity;

  gl_FragColor = vec4(uColour * a, a);
}
