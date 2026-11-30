// The lowest stretch of the root dissolves, pixel by pixel
if (smoothstep(uTip.x, uTip.y, vRockAt.y) < bayer4(gl_FragCoord.xy))
  discard;

vec3 rockNormal = normalize(vRockNormal);
float rockAngle = atan(vRockAt.z, vRockAt.x);

// Moss runs further down the wall in the notches
float notchNear = 0.0;

for (int k = 0; k < 4; k++) {
  float notchGap = atan(sin(rockAngle - uNotchAngles[k]), cos(rockAngle - uNotchAngles[k]));
  notchNear = max(notchNear, exp(-notchGap * notchGap / 0.08));
}

float spillLow = uSpill.x - uNotchSpill * notchNear;

if (uTextured > 0.5) {
  vec3 weight = pow(abs(rockNormal), vec3(4.0));
  weight /= weight.x + weight.y + weight.z;

  vec3 at = vRockAt * uScale;
  vec3 stone = boxed(uRock, at, weight);
  vec3 green = boxed(uMoss, at * 1.6, weight);

  // Thick on the crown, then in patches spilling over the rim and
  // thinning down the sides
  float crown = smoothstep(0.35, 0.85, rockNormal.y) * smoothstep(uCrown.x, uCrown.y, vRockAt.y);
  float spill = smoothstep(0.45, 0.75, patches(vRockAt * 1.8)) * smoothstep(spillLow, uSpill.y, vRockAt.y) * smoothstep(-0.5, 0.3, rockNormal.y);

  // The turf is a mat with some thickness to it: it turns over the crown's
  // edge and carries on a little way down the wall, to a ragged line
  float turfDepth = uTurf.y * mix(0.3, 1.0, patches(vec3(vRockAt.x, 0.0, vRockAt.z) * 4.5));
  float turned = smoothstep(uTurf.x - turfDepth - 0.02, uTurf.x - turfDepth, vRockAt.y) * step(vRockAt.y, uTurf.x + 0.06);

  // The ground between clumps is darker in patches, so the turf reads
  // as lumps with shade between them
  green *= mix(0.5, 1.0, patches(vRockAt * 3.2));

  diffuseColor.rgb *= mix(stone, green, clamp(crown + spill * 0.85 + turned, 0.0, 1.0) * uCover);
}

// Contact shade on the crown: round the crystal's foot, and at the
// rim where the turf turns over the edge
float onCrown = smoothstep(uCrown.x - 0.05, uCrown.x + 0.1, vRockAt.y);
float footShade = 1.0 - smoothstep(uFoot.x, uFoot.y, length(vRockAt.xz));
float rimShade = smoothstep(0.85, 0.45, rockNormal.y) * onCrown;

diffuseColor.rgb *= 1.0 - onCrown * footShade * uFoot.z - rimShade * uFoot.w;

// Strata in the side wall under the rim: bands of a slightly
// different shade, wavering a touch round the island
float wallFacing = smoothstep(0.6, 0.2, abs(rockNormal.y));
float wallZone = smoothstep(uStrata.z, 0.0, uCrown.x - vRockAt.y) * step(vRockAt.y, uCrown.x + 0.05);
float strataBand = floor((vRockAt.y + 0.02 * sin(rockAngle * 5.0)) / uStrata.x);
float strataShade = 1.0 + (rockHash(vec3(strataBand, 1.7, 3.1)) - 0.5) * 2.0 * uStrata.y;

diffuseColor.rgb *= mix(1.0, strataShade, wallFacing * wallZone);

// Darker underneath, deepest toward the point
float rockBelow = 1.0 - smoothstep(uTip.x, uCrown.x, vRockAt.y);
diffuseColor.rgb *= mix(1.0, uUnder, clamp(rockBelow * 0.7 + max(0.0, -rockNormal.y) * 0.4, 0.0, 1.0));
