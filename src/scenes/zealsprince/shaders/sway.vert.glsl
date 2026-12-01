#ifdef USE_INSTANCING
  // A leaf moves whole with the spot it grows from, and its instance matrix
  // is a turn and one scale, so the move goes back into its own space by
  // the transpose over the scale squared
  vec3 leafRoot = instanceMatrix[3].xyz;
  mat3 leafFrame = mat3(instanceMatrix);
  transformed += transpose(leafFrame) * (hangAt(leafRoot) + leanAt(leafRoot)) / dot(leafFrame[0], leafFrame[0]);

  // Its free end flutters, each leaf in its own time. The frame goes into
  // the phase because a head's petals all grow from one spot.
  float leafPhase = dot(leafRoot + leafFrame[0] * 7.0, vec3(12.9898, 78.233, 37.719));
  transformed.z += sin(uWindTime * uFlutter.y + leafPhase) * uFlutter.x * position.y * position.y;
#else
  transformed += hangAt(transformed) + leanAt(transformed);
#endif
