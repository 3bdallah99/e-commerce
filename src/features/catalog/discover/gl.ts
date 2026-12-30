import { FULLSCREEN_VERTEX, SURFACE_FRAGMENT } from "./shaders";

export type Gl = WebGL2RenderingContext;

export type Program = {
  use: () => void;
  /** Sets a value by name. One the shader does not use is skipped. */
  set: (name: string, value: number | readonly number[]) => void;
  /** Says which texture unit a picture is read from. */
  sampler: (name: string, unit: number) => void;
};

function compile(gl: Gl, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("No shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

export function createProgram(
  gl: Gl,
  vertex: string,
  fragment: string,
): Program {
  const program = gl.createProgram();
  const shaders = [
    compile(gl, gl.VERTEX_SHADER, vertex),
    compile(gl, gl.FRAGMENT_SHADER, fragment),
  ];
  for (const shader of shaders) gl.attachShader(program, shader);
  gl.bindAttribLocation(program, 0, "corner");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const reasons = shaders.map((shader) => gl.getShaderInfoLog(shader));
    throw new Error([gl.getProgramInfoLog(program), ...reasons].join("\n"));
  }
  for (const shader of shaders) gl.deleteShader(shader);

  const uniforms = new Map<
    string,
    { type: number; location: WebGLUniformLocation }
  >();
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    const location = info && gl.getUniformLocation(program, info.name);
    if (info && location) {
      uniforms.set(info.name.replace("[0]", ""), { type: info.type, location });
    }
  }

  return {
    use: () => gl.useProgram(program),
    set(name, value) {
      const uniform = uniforms.get(name);
      if (!uniform) return;
      const { type, location } = uniform;
      const list = typeof value === "number" ? [value] : value;
      if (type === gl.INT) gl.uniform1i(location, list[0]);
      else if (type === gl.FLOAT) gl.uniform1fv(location, list);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(location, list);
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(location, list);
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(location, list);
      else if (type === gl.FLOAT_MAT3) {
        gl.uniformMatrix3fv(location, false, list);
      }
    },
    sampler(name, unit) {
      const uniform = uniforms.get(name);
      if (uniform) gl.uniform1i(uniform.location, unit);
    },
  };
}

/** The unit used while a texture is made, so it never replaces one in use. */
const WORK_UNIT = 7;

export function createTexture(
  gl: Gl,
  source: TexImageSource | null,
  {
    smaller = false,
    seeThrough = false,
    repeat = gl.CLAMP_TO_EDGE as number,
  } = {},
): WebGLTexture {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + WORK_UNIT);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    smaller ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (source) {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, seeThrough);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (smaller) gl.generateMipmap(gl.TEXTURE_2D);
  }
  return texture;
}

export function bindTextures(gl: Gl, textures: readonly WebGLTexture[]) {
  for (const [unit, texture] of textures.entries()) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  }
}

/** One triangle that covers the canvas, for shaders that work per pixel. */
export function createFullscreen(gl: Gl) {
  const shape = gl.createVertexArray();
  gl.bindVertexArray(shape);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return {
    draw() {
      gl.bindVertexArray(shape);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/**
 * Draws the brick wall or the creased paper once into a texture, because
 * working them out again for every frame would be too slow for a phone.
 */
export function createSurfaces(gl: Gl, fullscreen: { draw: () => void }) {
  const program = createProgram(gl, FULLSCREEN_VERTEX, SURFACE_FRAGMENT);
  const frame = gl.createFramebuffer();
  return (
    kind: "bricks" | "paper",
    width: number,
    height: number,
    scale: number,
    repeat: number,
  ) => {
    const texture = createTexture(gl, null, { repeat });
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      width,
      height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    gl.viewport(0, 0, width, height);
    program.use();
    program.set("uScale", scale);
    program.set("uPaper", kind === "paper" ? 1 : 0);
    fullscreen.draw();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return texture;
  };
}

const COLORS = {
  cInk: "--ink",
  cInk2: "--ink-2",
  cInk3: "--ink-3",
  cBrand: "--brand",
  cDeep: "--brand-deep",
  cLilac: "--lilac",
  cBone: "--bone",
  cTag: "--tag",
};

export function toRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.trim().slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/** The store's colours, so a scene changes with the set the admin picks. */
export function setColors(program: Program, element: Element) {
  const style = getComputedStyle(element);
  program.use();
  for (const [name, variable] of Object.entries(COLORS)) {
    program.set(name, toRgb(style.getPropertyValue(variable)));
  }
}

/** Makes a canvas for a scene, or throws when the device cannot draw one. */
export function createCanvas(host: HTMLElement, onLost: () => void) {
  // Always a new one: a canvas whose context was given back stays useless.
  const canvas = document.createElement("canvas");
  canvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;display:block";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!gl) throw new Error("No WebGL 2");
  const lost = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);
  host.append(canvas);
  return {
    canvas,
    gl,
    destroy() {
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}

/**
 * Calls `step` before each frame while it is needed: the section is on screen
 * and something moved lately. `step` gets the seconds since the last frame and
 * answers whether it wants another one.
 */
export function createLoop(
  stage: HTMLElement,
  step: (seconds: number, now: number) => boolean,
  onVisible: () => void,
) {
  let frame = 0;
  let last = 0;
  let visible = false;
  const run = (now: number) => {
    const seconds = Math.min(0.5, Math.max(0, now - last) / 1000 || 0.016);
    last = now;
    frame = 0;
    if (step(seconds, now) && visible) frame = requestAnimationFrame(run);
  };
  const wake = () => {
    if (frame || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(run);
  };
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        if (entry.intersectionRatio >= 0.3) onVisible();
        wake();
      }
    },
    { threshold: [0, 0.3] },
  );
  observer.observe(stage);
  return {
    wake,
    destroy() {
      visible = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
    },
  };
}

/**
 * Sizes the canvas for the screen, and draws fewer pixels when the device
 * cannot keep up, so the movement stays smooth on a slow phone.
 */
export function createSharpness(canvas: HTMLCanvasElement, limit: number) {
  let ratio = 1;
  let slow = 0;
  const apply = (width: number, height: number) => {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  };
  return {
    get ratio() {
      return ratio;
    },
    fit(width: number, height: number, most: number) {
      const wanted = Math.min(window.devicePixelRatio || 1, most);
      ratio = Math.min(wanted, Math.sqrt(limit / (width * height)));
      apply(width, height);
    },
    /** Longer gaps are a tab in the background, not a slow device. */
    watch(seconds: number, width: number, height: number) {
      if (seconds > 0.024 && seconds < 0.09) slow++;
      else if (slow > 0) slow--;
      if (slow > 30 && ratio > 0.8) {
        slow = 0;
        ratio *= 0.84;
        apply(width, height);
      }
    },
  };
}
