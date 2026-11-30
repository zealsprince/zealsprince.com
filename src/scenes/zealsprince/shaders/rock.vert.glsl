#ifdef USE_INSTANCING
  // Pebbles are instanced: work in the island's space, not the pebble's
  vRockAt = (instanceMatrix * vec4(position, 1.0)).xyz;
  vRockNormal = normalize(mat3(instanceMatrix) * normal);
#else
  vRockAt = position;
  vRockNormal = normal;
#endif
