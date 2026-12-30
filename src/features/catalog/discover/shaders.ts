/** Shader code that both scenes of the "discover" section use. */

export const FULLSCREEN_VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

/** The store's colours, set by `setColors`. */
export const COLOR_UNIFORMS = `
uniform vec3 cInk, cInk2, cInk3, cBrand, cDeep, cLilac, cBone, cTag;`;

export const NOISE = `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float clouds(vec2 p) {
  return noise(p) * 0.5 + noise(p * 2.03 + 7.0) * 0.27
       + noise(p * 4.1 + 13.0) * 0.15 + noise(p * 8.3 + 29.0) * 0.08;
}`;

/**
 * Red and green hold the slope of the surface. For the wall, blue is the shade
 * of the brick and alpha is 0 in the gaps; plaster is brighter than any brick.
 */
export const SURFACE_FRAGMENT = `#version 300 es
precision highp float;
uniform float uScale;
uniform int uPaper;
out vec4 color;
${NOISE}
float shade, solid;
float bricks(vec2 p) {
  p += (vec2(noise(p * 0.045), noise(p * 0.045 + 50.0)) - 0.5) * 7.0;
  vec2 size = vec2(98.0, 37.0);
  float row = floor(p.y / size.y);
  vec2 cell = vec2(p.x / size.x + mod(row, 2.0) * 0.5 + hash(vec2(row, 3.0)) * 0.12,
                   p.y / size.y);
  vec2 id = floor(cell), f = fract(cell) * size;
  float gap = min(min(f.x, size.x - f.x), min(f.y, size.y - f.y));
  float brick = smoothstep(1.5, 7.0, gap), random = hash(id + 0.5);
  float height = brick * (0.72 + 0.28 * random) + clouds(p * 0.10) * 0.34 * brick
               + noise(p * 0.75) * 0.07 + clouds(p * 0.035) * 0.12;
  float plaster = smoothstep(0.565, 0.595,
    clouds(p * 0.0062 + vec2(4.0, 9.0)) + noise(p * 0.12) * 0.03);
  float smoothHeight = 1.32 + clouds(p * 0.03) * 0.22 + noise(p * 0.5) * 0.035;
  float crack = smoothstep(0.0, 0.018, abs(clouds(p * 0.014 + 31.0) - 0.5));
  smoothHeight -= (1.0 - crack) * 0.16;
  shade = mix(random, 1.35, plaster);
  solid = mix(brick, 1.0, plaster);
  return mix(height, smoothHeight, plaster);
}
float creases(vec2 p) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    vec2 q = p * (0.9 + k * 0.9) + k * 17.0;
    sum += (1.0 - smoothstep(0.0, 0.16, abs(noise(q + noise(q * 1.7) * 1.3) - 0.5)))
         * (0.55 - k * 0.13);
  }
  return sum * 0.5 + clouds(p * 3.0) * 0.35;
}
void main() {
  vec2 p = gl_FragCoord.xy / uScale;
  if (uPaper == 0) {
    float e = 1.2, h = bricks(p), s = shade, k = solid;
    vec2 slope = vec2(bricks(p + vec2(e, 0.0)) - h, bricks(p + vec2(0.0, e)) - h);
    color = vec4(clamp(0.5 - slope * 1.9, 0.0, 1.0), s * 0.6, k);
  } else {
    p /= 60.0;
    float e = 0.02, h = creases(p);
    vec2 slope = vec2(creases(p + vec2(e, 0.0)) - h, creases(p + vec2(0.0, e)) - h);
    color = vec4(clamp(0.5 - slope * 2.6, 0.0, 1.0), noise(p * 9.0), 1.0);
  }
}`;

/** The colour of the wall for one point of the texture that `bricks` drew. */
export const WALL_COLOR = `
vec3 wallColor(vec4 surface) {
  float s = surface.b / 0.6;
  vec3 brick = mix(mix(cInk3, cDeep, 0.42) * 1.15, mix(cDeep, cBrand, 0.42) * 1.02,
                   clamp(s, 0.0, 1.0));
  vec3 wall = mix(cInk2 * 0.9, brick, surface.a);
  return mix(wall, mix(cInk3, cLilac, 0.34), smoothstep(1.05, 1.3, s));
}`;
