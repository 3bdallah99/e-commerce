import { COLOR_UNIFORMS, NOISE, WALL_COLOR } from "./shaders";

/** The shader keeps the posters in lists of this length. */
export const MAX_POSTERS = 10;

/**
 * A dark brick wall with posters on it, lit by a torch. For each pixel it finds
 * the poster on top, then follows the light back to see what stands in its way.
 */
export const TORCH_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uCanvas, uLight, uWall, uHalf;
uniform float uRatio, uCamera, uReach, uPower, uDay, uTime, uLevel;
uniform int uCount;
/* x, y, cosine and sine of the tilt */
uniform vec4 uPlace[${MAX_POSTERS}];
/* scale, height above the wall, order, place in the pictures */
uniform vec4 uState[${MAX_POSTERS}];
uniform sampler2D uBricks, uPaint, uPaper, uPictures;
${COLOR_UNIFORMS}
out vec4 color;
${NOISE}
${WALL_COLOR}

vec2 onPoster(int i, vec2 p) {
  vec2 d = p - uPlace[i].xy;
  return vec2(d.x * uPlace[i].z + d.y * uPlace[i].w,
              -d.x * uPlace[i].w + d.y * uPlace[i].z) / uState[i].x;
}
float box(vec2 q, vec2 b) {
  vec2 d = abs(q) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / uRatio + uCamera,
                (uCanvas.y - gl_FragCoord.y) / uRatio);

  int top = -1;
  float best = -1.0;
  bool tape = false;
  vec2 q = vec2(0.0);
  for (int i = 0; i < uCount; i++) {
    vec2 here = onPoster(i, p);
    float edge = box(here, uHalf);
    if (edge > 14.0) continue;
    float torn = 0.0;
    if (abs(edge) < 2.0) {
      torn = (textureLod(uPaper, (here + uState[i].w * 31.0) / 340.0, 0.0).b - 0.5) * 2.4;
    }
    vec2 t = here - vec2(4.0, -uHalf.y + 1.0);
    t = vec2(t.x * 0.997 + t.y * 0.07, t.y * 0.997 - t.x * 0.07);
    bool onTape = abs(t.y) < 10.0
               && abs(t.x) < 34.0 + 3.0 * step(0.5, fract(t.y / 5.0));
    if ((onTape || edge < torn) && uState[i].z > best) {
      best = uState[i].z; top = i; tape = onTape; q = here;
    }
  }

  vec3 normal, base;
  float height = 0.0, shine = 0.0;
  vec4 brick = texture(uBricks, p / uWall);
  vec4 paint = texture(uPaint, p / uWall);
  if (top < 0) {
    normal = normalize(vec3((brick.rg - 0.5) * 3.4, 0.62));
    base = wallColor(brick);
  } else {
    height = uState[top].y;
    vec4 crease = textureLod(uPaper, (q + uState[top].w * 47.0) / 210.0, 0.0);
    normal = normalize(vec3((crease.rg - 0.5) * 0.46, 1.0));
    float place = uState[top].w;
    vec2 cell = vec2(mod(place, 5.0), floor(place / 5.0));
    vec2 inside = clamp((q / (uHalf - 6.0)) * 0.5 + 0.5, 0.004, 0.996);
    vec3 picture = textureLod(uPictures, (cell + inside) / vec2(5.0, 2.0), uLevel).rgb;
    base = mix(picture, cBone * 0.97, smoothstep(-0.6, 0.6, box(q, uHalf - 6.0)));
    shine = 0.09;
    if (tape) { base = cTag * (0.92 + 0.08 * crease.b); shine = 0.3; }
  }

  /* Shadows: from the torch, and a short one that is always there. */
  float lamp = uReach * 0.62, lit = 1.0, near = 1.0;
  for (int i = 0; i < uCount; i++) {
    float above = uState[i].y;
    if (i == top || above <= height + 0.2) continue;
    float along = (above - height) / (lamp - height);
    float d = box(onPoster(i, p + (uLight - p) * along), uHalf) * uState[i].x;
    float soft = 1.2 + above * 0.16;
    lit *= smoothstep(-soft, soft, d);
    float drop = (above - height) * 0.32 + 2.0;
    float under = box(onPoster(i, p - vec2(drop * 0.8, drop)), uHalf) * uState[i].x;
    near *= mix(0.34, 1.0, smoothstep(-1.0, 1.0 + above * 0.1, under));
  }

  vec2 toLight = uLight - p;
  float d = length(toLight) / uReach;
  vec3 ray = normalize(vec3(toLight, lamp * (top < 0 ? 0.62 : 1.35)));
  float facing = max(dot(normal, ray), 0.0);
  /* The beam ends in printed dots instead of a soft glow. */
  mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
  float dots = length(fract(turn * p / 7.0) - 0.5);
  float fade = 1.0 - smoothstep(0.72, 1.22, d);
  float beam = uPower * smoothstep(-0.07, 0.07, fade * 0.82 - dots)
             * (1.0 + 0.07 * sin(d * 19.0 + 1.0) * smoothstep(1.0, 0.2, d))
             * (1.16 - 0.42 * smoothstep(0.0, 1.0, d));
  vec3 glow = mix(vec3(1.0, 0.965, 0.88), cLilac * 1.05, smoothstep(0.55, 1.05, d));

  vec3 night = mix(cLilac, vec3(1), 0.35) * 0.23;
  vec3 day = vec3(1.0, 0.98, 0.94) * (top < 0 ? 0.8 : 0.94);
  vec3 ambient = mix(night, day, uDay) * near
    * (0.62 + 0.51 * max(dot(normal, normalize(vec3(-0.45, -0.65, 0.75))), 0.0));
  vec3 c = base * (ambient + glow * beam * facing * lit
    * (top < 0 ? 2.15 : 1.06) * (1.0 - uDay * 0.86));
  vec3 halfway = normalize(ray + vec3(0, 0, 1));
  c += glow * shine * pow(max(dot(normal, halfway), 0.0), 46.0) * beam * lit;

  /* Paint that only the torch shows. */
  if (top < 0) {
    float grain = smoothstep(0.1, 0.7, noise(p * 0.9) * 0.6 + brick.a * 0.6)
                * (0.72 + 0.28 * brick.a);
    float seen = beam * lit * (1.0 - uDay);
    c = mix(c, c * 0.45, paint.a * seen);
    c += paint.rgb * grain * (seen * 1.22 + 0.018 * (1.0 - uDay));
  }

  /* Dust in the beam, a little grain, and darker edges for the title. */
  vec2 air = (p + vec2(uTime * 9.0, sin(uTime * 0.4 + p.y * 0.01) * 12.0 - uTime * 5.0)) / 64.0;
  vec2 id = floor(air), speck = vec2(hash(id), hash(id + 9.0)) * 0.8 + 0.1;
  c += cBone * smoothstep(1.7, 0.5, length((fract(air) - speck) * 64.0))
     * beam * 0.42 * step(0.45, hash(id + 3.0));
  c *= 0.965 + 0.07 * hash(gl_FragCoord.xy * 0.731);
  float y = p.y / uWall.y;
  c *= 1.0 - 0.5 * smoothstep(0.2, 0.0, y) * (1.0 - uDay * 0.5)
           - 0.35 * smoothstep(0.86, 1.0, y);
  color = vec4(c, 1.0);
}`;
