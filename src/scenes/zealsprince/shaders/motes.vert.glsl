uniform float uPixels;
uniform float uSize;

void main() {
  vec4 eye = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uSize * uPixels / -eye.z;
  gl_Position = projectionMatrix * eye;
}
