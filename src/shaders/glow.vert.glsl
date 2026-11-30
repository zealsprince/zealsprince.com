// Point sprites sized in world units, with an optional exponential fog that
// matches three's FogExp2 so points and fogged lines fade at the same rate.
attribute float aSize;
attribute float aAlpha;

// Pixels per world unit at a depth of one
uniform float uScale;
// Cap in pixels, since a sprite passing the camera would otherwise blow up
// past what most GPUs will draw
uniform float uMaxSize;
// FogExp2 density, zero for none
uniform float uFog;

varying float vAlpha;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  float depth = max(-mvPosition.z, 0.001);

  gl_PointSize = min(aSize * uScale / depth, uMaxSize);

  float fog = 1.0 - exp(-uFog * uFog * depth * depth);
  vAlpha = aAlpha * (1.0 - fog);

  gl_Position = projectionMatrix * mvPosition;
}
