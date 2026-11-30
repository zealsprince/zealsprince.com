{
  float base = 1.0 - smoothstep(0.0, uFrostReach, vAlong);
  float lines = smoothstep(0.86, 1.0, sin(vAlong * uLines + sin(vAlong * 9.0) * 2.0));
  float frost = clamp(max(vFrost, base) + lines * uLineStrength, 0.0, 1.0);

  roughnessFactor = mix(roughnessFactor, uFrostRoughness, frost);
}
