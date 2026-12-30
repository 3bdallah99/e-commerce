import {
  bindTextures,
  createCanvas,
  createFullscreen,
  createLoop,
  createProgram,
  createSharpness,
  createSurfaces,
  createTexture,
  setColors,
} from "./gl";
import {
  createSheet,
  drawCover,
  drawPlaceholder,
  type Fonts,
  gameFont,
  loadFonts,
  loadImage,
} from "./pictures";
import { FULLSCREEN_VERTEX } from "./shaders";
import { MAX_POSTERS, TORCH_FRAGMENT } from "./torch-shader";
import {
  clamp,
  type DiscoverItem,
  prefersCalm,
  type Scene,
  type SceneOptions,
} from "./types";

type TorchOptions = SceneOptions & {
  /** The label under the poster in the light, and the price on it. */
  label: HTMLElement;
  price: HTMLElement;
};

export type TorchScene = Scene & {
  /** Lights the whole wall, or leaves only the torch. */
  setLights: (on: boolean) => void;
};

/** Small differences, so the posters look put up by hand. */
const TILTS = [-3.5, 2.5, -1.5, 4, -4.5, 2, -2.5, 3.5, -3, 2.2];
const RISES = [0.1, -0.55, 0.45, -0.2, 0.6, -0.5, 0.25, -0.7, 0.5, -0.1];

const CELL_WIDTH = 384;
const CELL_HEIGHT = 512;
/** How long the torch rests on a poster while it moves on its own. */
const REST = 2700;

/** All pictures in one texture, five in a row, as the shader expects. */
async function drawPictures(
  items: readonly DiscoverItem[],
  color: (name: string) => string,
  fonts: Fonts,
) {
  const { canvas, context } = createSheet(CELL_WIDTH * 5, CELL_HEIGHT * 2);
  const images = await Promise.all(
    items.map(({ picture }) => (picture ? loadImage(picture) : null)),
  );
  for (const [i, image] of images.entries()) {
    const x = (i % 5) * CELL_WIDTH;
    const y = Math.floor(i / 5) * CELL_HEIGHT;
    if (image) {
      drawCover(context, image, x, y, CELL_WIDTH, CELL_HEIGHT);
    } else {
      const cell = createSheet(CELL_WIDTH, CELL_HEIGHT);
      drawPlaceholder(cell.context, color, fonts, items[i]);
      context.drawImage(cell.canvas, x, y);
    }
  }
  return canvas;
}

type Layout = {
  width: number;
  height: number;
  /** The whole wall, of which the section shows a part. */
  wall: number;
  gap: number;
  posterWidth: number;
  posterHeight: number;
  reach: number;
  middle: number;
  xs: number[];
  ys: number[];
};

/** Writing and doodles between the posters, which only the torch shows. */
function drawPaint(
  { wall, height, gap, xs }: Layout,
  items: readonly DiscoverItem[],
  color: (name: string) => string,
  fonts: Fonts,
) {
  const scale = Math.min(1.25, 4000 / wall);
  const { canvas, context } = createSheet(
    Math.round(wall * scale),
    Math.round(height * scale),
  );
  context.scale(scale, scale);
  context.lineCap = "round";
  context.lineJoin = "round";
  context.textAlign = "center";
  const [lilac, tag, bone, ok, hot] = [
    "--lilac",
    "--tag",
    "--bone",
    "--ok",
    "--hot",
  ].map(color);

  const write = (
    text: string,
    x: number,
    y: number,
    size: number,
    ink: string,
    turn: number,
  ) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.font = `${size}px ${gameFont(fonts, text)}`;
    context.fillStyle = ink;
    context.shadowColor = ink;
    context.shadowBlur = size * 0.12;
    context.fillText(text, 0, 0);
    context.restore();
  };
  const draw = (points: [number, number][], ink: string, thick: number) => {
    context.save();
    context.strokeStyle = ink;
    context.lineWidth = thick;
    context.shadowColor = ink;
    context.shadowBlur = 10;
    context.beginPath();
    for (const [x, y] of points) context.lineTo(x, y);
    context.stroke();
    context.restore();
  };
  const crown = (x: number, y: number, size: number, ink: string) =>
    draw(
      [
        [-1, 0.6],
        [-1.1, -0.5],
        [-0.45, 0.05],
        [0, -0.8],
        [0.45, 0.05],
        [1.1, -0.5],
        [1, 0.6],
        [-1, 0.6],
      ].map(([dx, dy]) => [x + dx * size, y + dy * size]),
      ink,
      7,
    );
  const bolt = (x: number, y: number, size: number, ink: string) =>
    draw(
      [
        [0.3, -1],
        [-0.5, 0.1],
        [0.1, 0.1],
        [-0.3, 1],
      ].map(([dx, dy]) => [x + dx * size, y + dy * size]),
      ink,
      9,
    );
  const arrow = (x: number, y: number, ink: string) => {
    draw(
      [
        [x - 34, y],
        [x - 12, y - 4],
        [x + 2, y + 12],
        [x + 6, y + 40],
      ],
      ink,
      8,
    );
    draw(
      [
        [x - 14, y + 22],
        [x + 7, y + 44],
        [x + 24, y + 18],
      ],
      ink,
      8,
    );
  };

  const large = clamp(height * 0.24, 120, 175);
  const high = height * 0.185;
  const low = height * 0.86;
  for (const [i, x] of xs.entries()) {
    const between = x - gap / 2;
    const turn = Math.floor(i / 3) % 3;
    if (i % 3 === 0) {
      const word = items[i].gameTitle.split(" ")[0];
      if (word) {
        const size = Math.min(large * 0.62, (height * 0.9) / word.length);
        write(word, between, height * 0.47, size, i % 2 ? tag : lilac, -1.6);
      }
      crown(between, low + 6, 26, tag);
    } else if (i % 3 === 1) {
      const word = ["GG", "1UP", "LVL 99"][turn];
      write(
        word,
        between + 4,
        height * 0.5,
        large * 0.86,
        [hot, ok, tag][turn],
        -0.14,
      );
      write("PLAY", between, low, large * 0.6, lilac, -0.05);
    } else {
      const word = ["شوف!", "قرّب", "هنا!"][turn];
      write(word, between, low - 2, large * 0.66, [tag, ok, bone][turn], -0.06);
      bolt(between, height * 0.44, 46, lilac);
    }
    if (i % 2) arrow(x + gap * 0.36, high - 2, ok);
    else crown(x - gap * 0.36, high + 22, 17, hot);
  }

  // Specks without paint, as a spray can leaves them.
  context.globalCompositeOperation = "destination-out";
  for (let i = 0; i < (wall * height) / 260; i++) {
    context.globalAlpha = Math.random() * 0.7;
    context.fillRect(Math.random() * wall, Math.random() * height, 1.6, 1.6);
  }
  return canvas;
}

/** A dark wall of posters that customers search with a torch. */
export async function createTorchScene(
  options: TorchOptions,
): Promise<TorchScene> {
  const { stage, host, head, label, price, onChange, onOpen, onLost } = options;
  const items = options.items.slice(0, MAX_POSTERS);
  const calm = prefersCalm();
  const style = getComputedStyle(stage);
  const color = (name: string) => style.getPropertyValue(name).trim();
  const fonts = await loadFonts(stage);
  const pictures = await drawPictures(items, color, fonts);

  const { canvas, gl, destroy: destroyCanvas } = createCanvas(host, onLost);
  const sharpness = createSharpness(canvas, 2_600_000);
  let bricks: WebGLTexture | null = null;
  let paint: WebGLTexture | null = null;

  const setup = () => {
    const fullscreen = createFullscreen(gl);
    const program = createProgram(gl, FULLSCREEN_VERTEX, TORCH_FRAGMENT);
    const surface = createSurfaces(gl, fullscreen);
    const paper = surface("paper", 512, 512, 1, gl.REPEAT);
    setColors(program, stage);
    for (const [unit, name] of [
      "uBricks",
      "uPaint",
      "uPaper",
      "uPictures",
    ].entries()) {
      program.sampler(name, unit);
    }
    return {
      fullscreen,
      program,
      surface,
      paper,
      pictures: createTexture(gl, pictures, { smaller: true }),
    };
  };
  let graphics: ReturnType<typeof setup>;
  try {
    graphics = setup();
  } catch (error) {
    destroyCanvas();
    throw error;
  }
  const maxTexture = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  let layout = measure();

  let current = -1;
  /** The poster the buttons lead to, before the torch has arrived there. */
  let wanted: number | null = null;
  let walking = !calm && items.length > 1;
  let walkedAt = 0;
  let startedAt = 0;
  let movedAt = 0;
  let time = 0;
  let day = calm ? 1 : 0;
  let dayWanted = day;
  let dayAt = 0;
  const camera = { now: 0, to: 0 };
  const light = { x: 0, y: 0, toX: 0, toY: 0 };
  const lifts = items.map(() => 0);
  const speeds = items.map(() => 0);

  const farthest = () => Math.max(0, layout.wall - layout.width);
  const nearest = (x: number) =>
    layout.xs.reduce(
      (best, value, i) =>
        Math.abs(value - x) < Math.abs(layout.xs[best] - x) ? i : best,
      0,
    );

  function aim(index: number) {
    wanted = index;
    camera.to = clamp(layout.xs[index] - layout.width / 2, 0, farthest());
    light.toX = layout.xs[index] + layout.posterWidth * 0.1;
    light.toY = layout.middle - layout.posterHeight * 0.08;
  }

  function measure(): Layout {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const top = clamp(head.offsetHeight, 90, 130);
    const room = height - top - Math.max(138, label.offsetHeight) - 38;
    const posterHeight = Math.min(room / 1.2, height * 0.43);
    const posterWidth = posterHeight * 0.75;
    const margin = Math.max(posterWidth * 0.95, width / 2 - 620);
    const between = Math.max(1, items.length - 1);
    const gap = clamp(
      (width - 2 * margin) / between,
      posterWidth * 1.42,
      posterWidth * 1.9,
    );
    const wall = Math.round(
      Math.max(width, 2 * margin + gap * (items.length - 1)),
    );
    // The first one is on the right, where reading starts.
    const first = wall / 2 + (gap * (items.length - 1)) / 2;
    const middle = top + room / 2;
    const measured: Layout = {
      width,
      height,
      wall,
      gap,
      posterWidth,
      posterHeight,
      reach: height * 0.5,
      middle,
      xs: items.map((_, i) => first - i * gap),
      ys: items.map((_, i) => middle + RISES[i] * height * 0.04),
    };
    sharpness.fit(width, height, 1.5);

    const scale = Math.min(1.6, maxTexture / wall);
    if (bricks) gl.deleteTexture(bricks);
    if (paint) gl.deleteTexture(paint);
    bricks = graphics.surface(
      "bricks",
      Math.round(wall * scale),
      Math.round(height * scale),
      scale,
      gl.CLAMP_TO_EDGE,
    );
    paint = createTexture(gl, drawPaint(measured, items, color, fonts), {
      seeThrough: true,
    });
    return measured;
  }

  function render(power: number) {
    const { width, height, xs, ys, posterWidth, posterHeight, middle } = layout;
    const place: number[] = [];
    const state: number[] = [];
    for (const [i, x] of xs.entries()) {
      const lift = lifts[i];
      const turn = (TILTS[i] * (1 - 0.85 * lift) * Math.PI) / 180;
      const scale = 1 + 0.2 * lift;
      const y = ys[i] + (middle - ys[i]) * Math.max(0, lift) * 0.6;
      if (Math.abs(x - camera.now - width / 2) < width / 2 + posterWidth) {
        const above = 3 + (i % 3) + Math.max(0, lift) * 44;
        place.push(x, y, Math.cos(turn), Math.sin(turn));
        state.push(scale, above, (i % 4) * 0.05 + lift * 4 + 0.2, i);
      }
      if (i === current) {
        const right = x - camera.now + (posterWidth * scale) / 2;
        const bottom = y + (posterHeight * scale) / 2;
        price.style.transform = `translate(${right - price.offsetWidth * 0.8}px, ${bottom - price.offsetHeight * 0.72}px)`;
        const labelWidth = label.offsetWidth;
        const left = x - camera.now - labelWidth / 2;
        label.style.transform = `translate(${clamp(left, 16, width - labelWidth - 16)}px, ${middle + posterHeight * 0.6 + 22}px)`;
      }
    }

    const { program, fullscreen, paper } = graphics;
    if (!bricks || !paint) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    bindTextures(gl, [bricks, paint, paper, graphics.pictures]);
    program.use();
    program.set("uCanvas", [canvas.width, canvas.height]);
    program.set("uRatio", canvas.width / width);
    program.set("uCamera", camera.now);
    program.set("uWall", [layout.wall, height]);
    program.set("uHalf", [posterWidth / 2, posterHeight / 2]);
    // The hand that holds the torch is never quite still.
    const sway = calm ? 0 : 1;
    program.set("uLight", [
      light.x + Math.sin(time * 1.7) * 2.5 * sway,
      light.y + Math.cos(time * 1.3) * 3 * sway,
    ]);
    program.set("uReach", layout.reach);
    program.set("uPower", power);
    program.set("uDay", day);
    program.set("uTime", time);
    program.set(
      "uLevel",
      Math.max(0, Math.log2(CELL_WIDTH / (posterWidth * sharpness.ratio))),
    );
    program.set("uCount", place.length / 4);
    program.set("uPlace", place);
    program.set("uState", state);
    fullscreen.draw();
  }

  /** The torch flickers twice when it is switched on, never more often. */
  function torchPower(now: number) {
    if (!startedAt) return 0;
    const t = (now - startedAt) / 1000;
    if (calm || options.seenBefore || t > 0.62) return 1;
    if (t < 0.12) return 0.8;
    if (t < 0.34) return 0.05;
    return t < 0.42 ? 0.6 : 0.12;
  }

  function moveDay(now: number) {
    if (day === dayWanted) return;
    const t = (now - dayAt) / 1000;
    if (calm || t > 0.75) day = dayWanted;
    else if (!dayWanted) day = Math.max(0, 1 - t / 0.18);
    else if (t < 0.1) day = 0.55;
    else day = t < 0.32 ? 0.08 : 0.08 + (0.92 * (t - 0.32)) / 0.43;
  }

  const loop = createLoop(
    stage,
    (seconds, now) => {
      sharpness.watch(seconds, layout.width, layout.height);
      time += seconds;
      moveDay(now);
      if (walking && startedAt && now - walkedAt > REST) {
        walkedAt = now;
        if (current >= items.length - 1) walking = false;
        else aim(current + 1);
      }

      const follow = 1 - Math.exp(-seconds * (walking ? 3.6 : 10));
      const pan = 1 - Math.exp(-seconds * (walking ? 3.2 : 7));
      camera.now += (camera.to - camera.now) * (calm ? 1 : pan);
      light.x += (light.toX - light.x) * (calm ? 1 : follow);
      light.y += (light.toY - light.y) * (calm ? 1 : follow);
      const index = nearest(light.x);
      if (index !== current) {
        current = index;
        onChange(index, !walking);
      }

      let moving =
        Math.abs(camera.to - camera.now) +
        Math.abs(light.toX - light.x) +
        Math.abs(light.toY - light.y);
      const steps = Math.max(1, Math.ceil(seconds / 0.008));
      const h = seconds / steps;
      for (let i = 0; i < items.length; i++) {
        const goal = i === current ? 1 : 0;
        for (let step = 0; step < steps; step++) {
          speeds[i] += ((goal - lifts[i]) * 210 - speeds[i] * 19) * h;
          lifts[i] += speeds[i] * h;
        }
        if (calm) lifts[i] = goal;
        moving += Math.abs(goal - lifts[i]) + Math.abs(speeds[i]);
      }
      if (moving > 0.3) movedAt = now;
      render(torchPower(now));
      // The dust may stop a while after the last movement; it saves power.
      const quiet = calm ? 300 : 6000;
      return walking || day !== dayWanted || now - movedAt < quiet;
    },
    () => {
      if (startedAt) return;
      startedAt = performance.now();
      walkedAt = startedAt + 350;
    },
  );
  const wake = () => {
    movedAt = performance.now();
    loop.wake();
  };

  function go(by: number) {
    walking = false;
    aim(clamp((wanted ?? current) + by, 0, items.length - 1));
    wake();
  }

  const isControl = (target: EventTarget | null) =>
    target instanceof Element && target.closest("a, button") !== null;
  const point = (event: MouseEvent) => {
    const box = stage.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  /** The poster under the pointer, if there is one. */
  const posterAt = ({ x, y }: { x: number; y: number }) => {
    const index = nearest(x + camera.now);
    const scale = 1 + 0.2 * lifts[index];
    const inside =
      Math.abs(x + camera.now - layout.xs[index]) <
        (layout.posterWidth * scale) / 2 &&
      Math.abs(y - layout.ys[index]) < (layout.posterHeight * scale) / 2;
    return inside ? index : null;
  };

  const listening = new AbortController();
  const { signal } = listening;
  stage.addEventListener(
    "pointermove",
    (event) => {
      // Browsers also send this when the page moves under a still pointer.
      if (!startedAt || (!event.movementX && !event.movementY)) return;
      // The label stays in place while the customer reaches for its link.
      if (isControl(event.target)) return;
      const { x, y } = point(event);
      walking = false;
      wanted = null;
      const across = clamp((x / layout.width - 0.14) / 0.72, 0, 1);
      camera.to = across * farthest();
      light.toX = camera.to + x;
      light.toY = y;
      stage.style.cursor =
        posterAt({ x, y }) === current ? "pointer" : "crosshair";
      wake();
    },
    { signal },
  );
  stage.addEventListener(
    "click",
    (event) => {
      if (isControl(event.target)) return;
      const index = posterAt(point(event));
      if (index === null) return;
      if (index === current) return onOpen(index);
      walking = false;
      aim(index);
      wake();
    },
    { signal },
  );

  aim(clamp(options.start, 0, items.length - 1));
  camera.now = camera.to;
  if (options.seenBefore) {
    light.x = light.toX;
    light.y = light.toY;
    walking = false;
  } else {
    // Comes in from the corner below the first poster.
    light.x = layout.xs[0] + layout.posterWidth;
    light.y = layout.height * 0.95;
  }
  current = nearest(light.toX);
  onChange(current, false);
  render(0);

  let resizing: ReturnType<typeof setTimeout>;
  const resizes = new ResizeObserver(() => {
    const { width, height } = layout;
    if (stage.clientWidth === width && stage.clientHeight === height) return;
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (stage.clientWidth === 0) return;
      layout = measure();
      aim(current);
      camera.now = camera.to;
      light.x = light.toX;
      light.y = light.toY;
      wake();
    }, 120);
  });
  resizes.observe(stage);

  return {
    next: () => go(1),
    previous: () => go(-1),
    setLights(on) {
      dayWanted = on ? 1 : 0;
      dayAt = performance.now();
      wake();
    },
    destroy() {
      listening.abort();
      clearTimeout(resizing);
      resizes.disconnect();
      loop.destroy();
      stage.style.cursor = "";
      destroyCanvas();
    },
  };
}
