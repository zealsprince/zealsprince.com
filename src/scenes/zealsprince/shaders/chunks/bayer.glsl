// The 2x2 threshold matrix: 0 2 / 3 1
float bayer2(vec2 q) {
  return 2.0 * q.x + 3.0 * q.y - 4.0 * q.x * q.y;
}

// 8x8 Bayer threshold, 0 to 1, built up from the 2x2 one
float bayer8(vec2 cell) {
  vec2 q = floor(mod(cell, 8.0));

  return (
    16.0 * bayer2(mod(q, 2.0))
    + 4.0 * bayer2(mod(floor(q / 2.0), 2.0))
    + bayer2(floor(q / 4.0))
    + 0.5
  ) / 64.0;
}

// 4x4 Bayer threshold, 0 to 1
float bayer4(vec2 pixel) {
  vec2 q = floor(mod(pixel, 4.0));

  return (4.0 * bayer2(mod(q, 2.0)) + bayer2(floor(q / 2.0)) + 0.5) / 16.0;
}
