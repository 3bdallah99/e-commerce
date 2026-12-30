import { COLOR_UNIFORMS, NOISE, WALL_COLOR } from "./shaders";

/**
 * A thick card that floats over a wet street. Its front is a window: rays go on
 * through the picture until they meet it at the depth it has there, and near
 * parts rise out of the frame.
 */
export const CARD_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uCanvas, uCenter;
uniform float uRatio, uSize, uDistance, uTime, uSwirl, uDive, uPulse, uLevel, uStrength;
uniform mat3 uTurn;
uniform vec3 uPosition, uFrontLight, uBackLight;
uniform sampler2D uBricks, uPaper, uPicture, uDepth, uLabel, uBack;
${COLOR_UNIFORMS}
out vec4 color;
${NOISE}
${WALL_COLOR}

const vec2 HALF = vec2(0.75, 1.0);
const float THICK = 0.034, WALL = -1.55, FLOOR = -1.10;

float outline(vec2 p) {
  vec2 q = abs(p) - HALF + 0.075;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.075;
}
vec2 place(vec2 p) { return vec2(p.x / HALF.x * 0.5 + 0.5, 0.5 - p.y / HALF.y * 0.5); }
float depthAt(vec2 p) {
  return textureLod(uDepth, clamp(place(p), 0.004, 0.996), 0.0).r;
}
vec3 rainbow(float k) {
  return mix(0.5 + 0.5 * cos(6.2832 * (k + vec3(0.0, 0.33, 0.67))), cLilac, 0.22);
}

/* The side of a figure takes the colour of what is behind it, not of its edge. */
vec3 pictureAt(vec2 h, float level) {
  vec3 c = textureLod(uPicture, clamp(place(h), 0.0, 1.0), level).rgb;
  vec2 slope = vec2(depthAt(h + vec2(0.018, 0.0)) - depthAt(h - vec2(0.018, 0.0)),
                    depthAt(h + vec2(0.0, 0.018)) - depthAt(h - vec2(0.0, 0.018)));
  float steep = length(slope);
  if (steep < 0.07) return c;
  slope /= steep;
  float low = depthAt(h - slope * 0.05), high = depthAt(h + slope * 0.05);
  float middle = (low + high) * 0.5;
  vec3 behind = textureLod(uPicture, clamp(place(h - slope * 0.062), 0.0, 1.0), level + 1.6).rgb;
  vec3 front = textureLod(uPicture, clamp(place(h + slope * 0.010), 0.0, 1.0), level).rgb;
  vec3 split = mix(behind, front, smoothstep(middle - 0.05, middle + 0.03, depthAt(h)));
  return mix(c, split, smoothstep(0.07, 0.16, steep) * smoothstep(0.12, 0.25, high - low));
}

/* The colour and cover of the card for one ray. "full" is off for reflections. */
vec4 card(vec3 from, vec3 ray, bool full, out float far) {
  far = 1e3;
  mat3 back = transpose(uTurn);
  vec3 a = back * (from - uPosition), v = back * ray;
  if (abs(v.z) < 2e-4) v.z = -2e-4;
  float side = v.z < 0.0 ? 1.0 : -1.0;
  float toFace = (side * THICK - a.z) / v.z;
  if (toFace < 0.0) return vec4(0.0);

  vec2 q = (a + v * toFace).xy;
  float s = outline(q);
  float level = clamp(log2(1.0 / max(abs(v.z), 0.12)), 0.0, 3.0) * 0.8 + uLevel;
  vec2 slant = v.xy / max(abs(v.z), 0.18);
  float sweep = slant.x * 0.9 + slant.y * 0.55;
  float across = q.x * 0.8 + q.y * 0.55 + slant.x * 1.7;
  float glare = smoothstep(0.16, 0.0, abs(across - 0.25)) * 0.7
              + smoothstep(0.05, 0.0, abs(across - 0.52)) * 0.5;
  vec3 c = vec3(0.0);
  float cover = 0.0;

  if (side > 0.0) {
    vec2 h = q;
    float z = 0.0;
    bool hit = false, raised = false;
    /* Seen from the side, depth would only stretch the picture. */
    float relief = mix(0.25, 1.0, smoothstep(0.5, 0.93, abs(v.z) / length(v))) * uStrength;
    float rise = THICK + (mix(0.115, 0.17, uDive) - THICK) * relief;
    float sink = mix(0.32, 0.44, uDive) * relief;
    if (full) {
      for (int i = 0; i < 10; i++) {
        float plane = mix(rise, THICK, float(i) / 10.0);
        vec2 p = (a + v * ((plane - a.z) / v.z)).xy;
        if (outline(p) > -0.006) continue;
        if (mix(-sink, rise, depthAt(p)) >= plane) {
          h = p; z = plane; hit = raised = true;
          break;
        }
      }
      if (!hit && s < 0.0) {
        float last = THICK;
        vec2 before = q;
        for (int i = 1; i <= 15; i++) {
          float plane = mix(THICK, -sink, float(i) / 15.0);
          vec2 p = (a + v * ((plane - a.z) / v.z)).xy;
          if (mix(-sink, rise, depthAt(p)) >= plane) {
            vec2 low = before, high = p;
            float zLow = last, zHigh = plane;
            for (int j = 0; j < 4; j++) {
              vec2 halfway = (low + high) * 0.5;
              float zHalf = (zLow + zHigh) * 0.5;
              if (mix(-sink, rise, depthAt(halfway)) >= zHalf) { high = halfway; zHigh = zHalf; }
              else { low = halfway; zLow = zHalf; }
            }
            h = high; z = zHigh; hit = true;
            break;
          }
          before = p; last = plane;
        }
        if (!hit) { h = before; z = -sink; hit = true; }
      }
    } else {
      hit = s < 0.0;
    }
    if (hit) {
      float near = depthAt(h);
      c = full ? pictureAt(h, level)
               : textureLod(uPicture, clamp(place(h), 0.0, 1.0), level).rgb;
      /* Foil in the far parts of the picture, and glitter all over it. */
      float bar = pow(0.5 + 0.5 * sin((h.x * 1.2 + h.y) * 9.0 + sweep * 7.0), 3.0);
      c += rainbow(h.x * 0.5 + h.y * 0.7 + sweep * 0.9) * (bar * 0.20 + 0.05)
         * (1.0 - smoothstep(0.25, 0.6, near)) * (0.35 + dot(c, vec3(0.3, 0.6, 0.1)))
         * (1.0 - uDive * 0.6);
      vec2 grid = h * 62.0;
      float random = hash(floor(grid));
      float spark = step(0.86, random) * smoothstep(0.42, 0.05, length(fract(grid) - 0.5))
                  * pow(max(0.0, cos(sweep * 9.0 + random * 90.0)), 14.0);
      c += rainbow(random * 3.0 + sweep) * spark * 0.9 * (1.0 - 0.7 * uDive);
      c *= mix(1.0, 0.80 + 0.28 * smoothstep(-sink, rise, z), 0.8);

      if (!raised) {
        float rim = smoothstep(-0.058, -0.052, s);
        float line = smoothstep(-0.074, -0.070, s) * (1.0 - rim);
        vec3 foil = mix(cBone, rainbow(q.y * 0.8 + q.x * 0.4 + sweep * 1.3), 0.5)
          * (0.62 + 0.5 * pow(0.5 + 0.5 * sin(q.y * 5.0 + q.x * 3.0 + sweep * 9.0), 2.0))
          * (0.94 + 0.12 * step(0.5, fract((q.x + q.y) * 26.0)));
        c = mix(c * (1.0 - 0.65 * line), foil, rim);
        c *= 1.0 - 0.35 * smoothstep(-0.16, -0.058, s) * (1.0 - rim);
      }
      vec2 above = (a + v * ((THICK + 0.05 - a.z) / v.z)).xy;
      if (full && outline(above) < 0.0) {
        vec4 print = textureLod(uLabel, place(above), level) * (1.0 - uDive);
        c = c * (1.0 - print.a) + print.rgb;
      }
      c += vec3(1.0, 0.98, 1.0) * glare * 0.26 * (1.0 - uDive * 0.75);
      cover = raised ? 1.0 : smoothstep(0.004, -0.004, s);
      far = toFace;
    }
  } else if (s < 0.0) {
    c = textureLod(uBack, vec2(0.5 - q.x / HALF.x * 0.5, 0.5 - q.y / HALF.y * 0.5), level).rgb;
    float rim = smoothstep(-0.058, -0.052, s);
    vec3 shimmer = rainbow(q.y * 0.8 - q.x * 0.4 + sweep * 1.3);
    c += shimmer * smoothstep(0.34, 0.26, length(fract(q * 17.0) - 0.5)) * 0.10
       * (0.4 + 0.6 * pow(0.5 + 0.5 * sin((q.x - q.y) * 6.0 + sweep * 6.0), 2.0));
    vec3 foil = mix(cBone, shimmer, 0.5)
      * (0.62 + 0.5 * pow(0.5 + 0.5 * sin(q.y * 5.0 - q.x * 3.0 + sweep * 9.0), 2.0));
    c = mix(c, foil, rim) + glare * 0.20;
    cover = smoothstep(0.004, -0.004, s);
    far = toFace;
  }

  if (cover < 0.5) {
    /* The edge: metal outside, light in the middle. */
    for (int i = 1; i <= 10; i++) {
      float z = mix(side * THICK, -side * THICK, float(i) / 10.0);
      float along = (z - a.z) / v.z;
      vec2 p = (a + v * along).xy;
      if (outline(p) < 0.0) {
        vec3 light = mix(uFrontLight, vec3(1.0), 0.5) * 1.45;
        vec3 metal = mix(cInk3, cBone, 0.55) * (0.7 + 0.3 * sin(p.y * 5.0 + p.x * 4.0));
        c = mix(light, metal, smoothstep(0.35, 0.75, abs(z) / THICK));
        cover = 1.0; far = along;
        break;
      }
    }
  }
  return vec4(c, cover);
}

/* Both faces shine, so the light sweeps over the street as the card turns. */
vec3 shine(vec3 at, vec3 normal, float power) {
  vec3 toCard = uPosition - at;
  float d2 = dot(toCard, toCard);
  toCard /= sqrt(d2);
  float facing = dot(-toCard, uTurn * vec3(0, 0, 1));
  vec3 light = pow(max(facing, 0.0), 1.4) * uFrontLight
             + pow(max(-facing, 0.0), 1.4) * uBackLight;
  return light * max(dot(normal, toCard), 0.0) * power / (d2 * 0.55 + 0.35);
}

vec3 wall(vec3 at, float dots) {
  vec4 brick = texture(uBricks, (at.xy * vec2(1.0, -1.0) * 165.0 + vec2(450.0, 470.0)) / 900.0);
  vec3 normal = normalize(vec3((brick.rg - 0.5) * vec2(3.6, -3.6), 0.62));
  vec3 base = wallColor(brick) * 0.7 + 0.10 * (0.4 + 0.6 * brick.a);
  float angle = atan(at.y - uPosition.y, at.x);
  vec3 light = shine(at, normal, 3.1)
    * (0.62 + 0.38 * smoothstep(-0.25, 0.25, sin(angle * 9.0 + uSwirl * 0.8 + uTime * 0.12)));
  /* The light ends in printed dots, like the torch on large screens. */
  float bright = max(light.r, max(light.g, light.b));
  light *= mix(smoothstep(-0.12, 0.12, bright * 1.9 - dots), 1.0,
               smoothstep(0.22, 0.55, bright));
  float ring = exp(-pow((length(at.xy - uPosition.xy) - uPulse * 3.4) * 6.0, 2.0))
             * (1.0 - uPulse) * step(0.001, uPulse);
  light += uFrontLight * ring * 2.2 * smoothstep(-0.1, 0.1, ring * 1.2 - dots);
  return base * (mix(cLilac, vec3(1), 0.3) * 0.17 + light * 2.6);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y) / uRatio;
  vec2 screen = (p - uCenter) / uSize;
  screen.y = -screen.y;
  vec3 eye = vec3(0.0, 0.0, uDistance), ray = normalize(vec3(screen, -uDistance));
  float dots = length(fract(mat2(0.8, 0.6, -0.6, 0.8) * p / 6.5) - 0.5) * 1.35;

  float far = 1e3, ignored;
  vec4 top = vec4(0.0);
  if (length(screen) < 1.7 || uDive > 0.01) top = card(eye, ray, true, far);

  vec3 c = vec3(0.0);
  if (top.a < 0.995) {
    float toWall = (WALL - uDistance) / ray.z;
    float toFloor = ray.y < 0.0 ? FLOOR / ray.y : 1e3;
    if (toFloor < toWall) {
      vec3 at = eye + ray * toFloor;
      float puddle = smoothstep(0.40, 0.56, clouds(at.xz * 1.25 + 3.0));
      float grit = noise(at.xz * 70.0) * 0.6 + noise(at.xz * 150.0) * 0.4;
      vec2 ripple = textureLod(uPaper, at.xz * 0.22 + vec2(uTime * 0.004, 0.0), 0.0).rg - 0.5;
      float rough = mix(0.20, 0.035, puddle);
      vec3 normal = normalize(vec3(
        ripple.x * rough + (grit - 0.5) * 0.10 * (1.0 - puddle), 1.0, ripple.y * rough));
      vec3 up = reflect(ray, normal);
      up.y = abs(up.y);
      vec4 mirrored = card(at, up, false, ignored);
      vec3 seen = mix(wall(at + up * ((WALL - at.z) / min(up.z, -0.05)), dots),
                      mirrored.rgb, mirrored.a);
      c = mix(cInk, cInk3, 0.55) * (0.35 + 0.5 * grit) * (1.0 - puddle * 0.5)
        + shine(at, vec3(0, 1, 0), 0.9) * (0.18 + 0.28 * grit) * (1.0 - puddle * 0.6)
        + seen * mix(0.16, 0.62, puddle) * (1.25 - 0.45 * clamp(-ray.y * 2.0, 0.0, 1.0));
      vec2 below = vec2(at.x - uPosition.x, (at.z - uPosition.z) * 1.5);
      c *= mix(0.55, 1.0, smoothstep(0.1, 1.0, length(below)));
    } else {
      c = wall(eye + ray * toWall, dots);
    }
    vec2 haze = screen - uPosition.xy;
    c += uFrontLight * 0.10 * exp(-dot(haze, haze) * 1.1);
    float y = p.y / (uCanvas.y / uRatio);
    c *= 1.0 - (0.55 * smoothstep(0.16, 0.0, y) + 0.25 * smoothstep(0.84, 1.0, y))
             * (1.0 - uDive);
  }
  c = mix(c, top.rgb, top.a);
  c *= 0.97 + 0.06 * hash(gl_FragCoord.xy * 0.731);
  c *= 1.0 - uDive * 0.35
     * smoothstep(0.55, 1.25, length((p / (uCanvas / uRatio) - 0.5) * 2.0));
  gl_FragDepth = top.a > 0.5 ? clamp(far / 10.0, 0.0, 1.0) : 1.0;
  color = vec4(c, 1.0);
}`;

/** Sparks around the card, then the lines of light it leaves when it spins. */
export const SPARKS = 190;
export const TRAILS = 3 * 150;

export const SPARK_VERTEX = `#version 300 es
precision highp float;
uniform vec2 uCanvas, uCenter;
uniform float uRatio, uSize, uDistance, uTime, uSwirl, uSpeed, uDive;
uniform vec3 uFrontLight, uPosition, cBone;
out vec4 vColor;
out float vTrail;
float random(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
  float i = float(gl_VertexID);
  vec3 at;
  float cover, size;
  if (i < ${SPARKS}.0) {
    float radius = mix(0.85, 2.0, random(i));
    float angle = random(i + 5.0) * 6.283 + uTime * (0.08 + 0.12 * random(i + 7.0))
                + uSwirl * (0.30 + 0.45 * random(i + 2.0)) / radius;
    at = vec3(cos(angle) * radius,
              mod(random(i + 9.0) * 3.4 + uTime * (0.05 + 0.13 * random(i + 3.0)), 3.4) - 1.6,
              sin(angle) * radius * 0.95);
    size = 2.0 + 6.0 * pow(random(i + 4.0), 3.0);
    cover = (0.35 + 0.65 * random(i + 6.0)) * (0.6 + 0.4 * sin(uTime * 3.0 + i))
          * smoothstep(1.8, 1.3, abs(at.y));
    vColor.rgb = mix(uFrontLight * 1.2, cBone, random(i + 8.0) * 0.75);
    vTrail = 0.0;
  } else {
    float k = i - ${SPARKS}.0, line = floor(k / 150.0), along = mod(k, 150.0);
    float angle = uSwirl + line * 2.094 - along * 0.0125 * sign(uSpeed);
    float radius = 1.12 + 0.16 * line;
    at = vec3(cos(angle) * radius, (line - 1.0) * 0.55 + 0.12 * sin(angle * 2.0 + line),
              sin(angle) * radius);
    size = mix(9.0, 3.0, along / 150.0);
    cover = smoothstep(2.2, 9.0, abs(uSpeed)) * pow(1.0 - along / 150.0, 1.5) * 0.55;
    vColor.rgb = mix(uFrontLight * 1.4, cBone, 0.35);
    vTrail = 1.0;
  }
  at = (at + uPosition) * (1.0 + uDive * 0.12);
  /* Sparks close to the eye are large and faint, as if out of focus. */
  float away = uDistance - at.z, blurred = smoothstep(1.0, 2.1, at.z);
  size *= 1.0 + blurred * 2.8;
  cover *= 1.0 - blurred * 0.72;
  vec2 screen = (uCenter + vec2(at.x, -at.y) * uSize * uDistance / away)
              / (uCanvas / uRatio) * 2.0 - 1.0;
  gl_Position = vec4(screen.x, -screen.y, clamp(away / 10.0, 0.0, 1.0) * 2.0 - 1.0, 1.0);
  gl_PointSize = size * uRatio * uSize / 170.0 * uDistance / away * 1.5;
  vColor.a = cover;
}`;

export const SPARK_FRAGMENT = `#version 300 es
precision highp float;
in vec4 vColor;
in float vTrail;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float diamond = smoothstep(0.34, 0.22, abs(p.x) + abs(p.y) * 0.8);
  float glow = smoothstep(0.5, 0.0, length(p));
  float cover = mix(diamond * 0.75 + glow * 0.38, glow, vTrail) * vColor.a;
  color = vec4(vColor.rgb * cover, 1.0);
}`;
