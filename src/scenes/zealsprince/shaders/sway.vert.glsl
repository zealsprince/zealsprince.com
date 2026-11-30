#ifdef USE_INSTANCING
  // A leaf moves whole with the spot it grows from, and its instance matrix
  // is a turn and one scale, so the move goes back into its own space by
  // the transpose over the scale squared
  vec3 leafRoot = instanceMatrix[3].xyz;
  mat3 leafFrame = mat3(instanceMatrix);
  transformed += transpose(leafFrame) * hangAt(leafRoot) / dot(leafFrame[0], leafFrame[0]);

  // Its free end flutters, each leaf in its own time
  float leafPhase = dot(leafRoot, vec3(12.9898, 78.233, 37.719));
  transformed.z += sin(uWindTime * uFlutter.y + leafPhase) * uFlutter.x * position.y * position.y;
#else
  transformed += hangAt(transformed);
#endif
