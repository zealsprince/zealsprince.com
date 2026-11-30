{
  vec3 near = 1.0 - smoothstep(vec3(0.0), max(vBevel, vec3(1e-4)), vBary);
  vec3 rounded = normal;

  rounded += near.x * (normalize(normal + normalize(vAcross0)) - normal);
  rounded += near.y * (normalize(normal + normalize(vAcross1)) - normal);
  rounded += near.z * (normalize(normal + normalize(vAcross2)) - normal);

  normal = normalize(rounded);
}
