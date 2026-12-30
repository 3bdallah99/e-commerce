import { printBack, printLabel } from "./card-print";
import {
  CARD_FRAGMENT,
  SPARK_FRAGMENT,
  SPARK_VERTEX,
  SPARKS,
  TRAILS,
} from "./card-shader";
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
  toRgb,
} from "./gl";
import {
  createSheet,
  drawPlaceholder,
  loadFonts,
  loadImage,
  loadPicture,
  PICTURE_HEIGHT,
  PICTURE_WIDTH,
  type Picture,
} from "./pictures";
import { FULLSCREEN_VERTEX } from "./shaders";
import {
  FULL_TURN,
  HALF_TURN,
  movementFor,
  nearestTurn,
  productAt,
  restingTurn,
} from "./turns";
import {
  clamp,
  type DiscoverItem,
  prefersCalm,
  type Scene,
  type SceneOptions,
  wrap,
} from "./types";

type CardOptions = SceneOptions & {
  /** The name and the button under the card. */
  foot: HTMLElement;
  /** The store's logo, for the back of the card. */
  logo: string;
  /** The first spin ended, or the customer looked into a picture. */
  onLanded: () => void;
  onDive: () => void;
};

export type CardScene = Scene & {
  /** Browsers allow sound only after a tap, so it starts from a button. */
  setSound: (on: boolean) => void;
};

/** How long a finger rests on the card before the picture opens. */
const HOLD = 260;
/** Cards this far from the one on show are kept ready. */
const KEPT = 3;

type Kit = {
  /** Null until the picture has arrived. */
  picture: { image: WebGLTexture; depth: WebGLTexture } | null;
  strength: number;
  accent: Picture["accent"];
  label: WebGLTexture;
  back: WebGLTexture;
};

/** Air and a small chime, made by the browser, so there is nothing to load. */
function createSound() {
  const audio = new AudioContext();
  const length = audio.sampleRate * 2;
  const noise = audio.createBuffer(1, length, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.4;
  const volume = audio.createGain();
  volume.gain.value = 0;
  source.connect(filter).connect(volume).connect(audio.destination);
  source.start();

  return {
    air(speed: number, turn: number, dive: number) {
      const level =
        clamp((speed - 1.5) / 40, 0, 0.32) *
          (0.45 + 0.55 * Math.abs(Math.sin(turn))) +
        dive * 0.03;
      const now = audio.currentTime;
      volume.gain.setTargetAtTime(level, now, 0.03);
      filter.frequency.setTargetAtTime(
        280 + speed * 75 + dive * 120,
        now,
        0.04,
      );
    },
    quiet() {
      volume.gain.setTargetAtTime(0, audio.currentTime, 0.02);
    },
    chime() {
      for (const [pitch, level, seconds] of [
        [190, 0.35, 0.16],
        [1180, 0.09, 0.5],
        [1770, 0.05, 0.7],
      ]) {
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        const now = audio.currentTime;
        tone.frequency.value = pitch;
        gain.gain.setValueAtTime(level, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + seconds);
        tone.connect(gain).connect(audio.destination);
        tone.start();
        tone.stop(now + seconds);
      }
    },
    close: () => void audio.close(),
  };
}

/** A card that customers spin with a finger to see its back and the next one. */
export async function createCardScene(
  options: CardOptions,
): Promise<CardScene> {
  const { stage, host, head, foot, items, onChange, onLost } = options;
  const count = items.length;
  const calm = prefersCalm();
  const style = getComputedStyle(stage);
  const color = (name: string) => style.getPropertyValue(name).trim();
  const backLight = toRgb(color("--brand"));
  const start = clamp(options.start, 0, count - 1);
  const [fonts, logo] = await Promise.all([
    loadFonts(stage),
    loadImage(options.logo),
  ]);
  const load = (item: DiscoverItem) => loadPicture(item, color, fonts);
  const firstPicture = await load(items[start]);

  const { canvas, gl, destroy: destroyCanvas } = createCanvas(host, onLost);
  const sharpness = createSharpness(canvas, 1_500_000);

  const setup = () => {
    const fullscreen = createFullscreen(gl);
    const card = createProgram(gl, FULLSCREEN_VERTEX, CARD_FRAGMENT);
    const sparks = createProgram(gl, SPARK_VERTEX, SPARK_FRAGMENT);
    const surface = createSurfaces(gl, fullscreen);
    const bricks = surface("bricks", 1350, 1350, 1.5, gl.MIRRORED_REPEAT);
    const paper = surface("paper", 512, 512, 1, gl.REPEAT);
    setColors(sparks, stage);
    setColors(card, stage);
    for (const [unit, name] of [
      "uBricks",
      "uPaper",
      "uPicture",
      "uDepth",
      "uLabel",
      "uBack",
    ].entries()) {
      card.sampler(name, unit);
    }
    const waiting = createSheet(PICTURE_WIDTH / 2, PICTURE_HEIGHT / 2);
    return {
      fullscreen,
      card,
      sparks,
      bricks,
      paper,
      points: gl.createVertexArray(),
      waiting,
    };
  };
  let graphics: ReturnType<typeof setup>;
  try {
    graphics = setup();
  } catch (error) {
    destroyCanvas();
    throw error;
  }

  let destroyed = false;
  let turn = start * FULL_TURN;
  let speed = 0;
  let goal = turn;
  let mode: "drag" | "settle" = "settle";
  let settled = true;
  let current = -1;
  /** Which way the card leans, and which way it should. */
  const lean = { x: 0, y: 0, toX: 0, toY: 0 };
  let dive = 0;
  let diveTo = 0;
  let pulse = 0;
  let swirl = 0;
  let time = 0;
  const entrance = { y: 0, z: 0 };
  let started = false;
  let landed = false;
  let touchedAt = 0;
  let accent = firstPicture.accent;
  let sound: ReturnType<typeof createSound> | null = null;
  let size = 170;
  let center = { x: 0, y: 0 };
  let width = 0;
  let height = 0;

  /* ---- The cards that are ready ---- */
  const kits = new Map<number, Kit>();

  function setPicture(kit: Kit, picture: Picture) {
    if (kit.picture) {
      gl.deleteTexture(kit.picture.image);
      gl.deleteTexture(kit.picture.depth);
    }
    kit.picture = {
      image: createTexture(gl, picture.canvas, { smaller: true }),
      depth: createTexture(gl, picture.depth),
    };
    kit.strength = picture.strength;
    kit.accent = picture.accent;
  }

  /** Until a picture arrives its card shows the name of the game. */
  function waitingPicture(item: DiscoverItem): Picture {
    const { canvas: sheet, context } = graphics.waiting;
    drawPlaceholder(context, color, fonts, item);
    return {
      canvas: sheet,
      depth: createSheet(1, 1).canvas,
      strength: 0,
      accent: backLight,
    };
  }

  function kitFor(index: number): Kit {
    let kit = kits.get(index);
    if (!kit) {
      const item = items[index];
      kit = {
        picture: null,
        strength: 0,
        accent: backLight,
        label: createTexture(gl, printLabel(item, color, fonts), {
          smaller: true,
          seeThrough: true,
        }),
        back: createTexture(gl, printBack(item, logo, color, fonts), {
          smaller: true,
        }),
      };
      kits.set(index, kit);
    }
    return kit;
  }

  const distance = (index: number) => {
    const apart = wrap(index - current, count);
    return Math.min(apart, count - apart);
  };

  /** Prepares the nearest cards one by one, so no frame waits for all of them. */
  let preparing = false;
  async function prepare() {
    if (preparing) return;
    preparing = true;
    for (;;) {
      const next = items
        .map((_, index) => index)
        .filter(
          (index) => distance(index) <= KEPT && !loadedPictures.has(index),
        )
        .sort((a, b) => distance(a) - distance(b))[0];
      if (next === undefined || destroyed) break;
      loadedPictures.add(next);
      const picture = await load(items[next]);
      if (destroyed) break;
      setPicture(kitFor(next), picture);
      wake();
      // Lets the finger be followed between two cards.
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    preparing = false;
    for (const [index, kit] of kits) {
      if (distance(index) <= KEPT + 1 || destroyed) continue;
      for (const texture of [kit.label, kit.back]) gl.deleteTexture(texture);
      if (kit.picture) {
        gl.deleteTexture(kit.picture.image);
        gl.deleteTexture(kit.picture.depth);
      }
      kits.delete(index);
      loadedPictures.delete(index);
    }
  }
  const loadedPictures = new Set([start]);

  /* ---- Drawing ---- */
  let measured = "";
  /** Answers whether anything changed since the last time. */
  function measure(): boolean {
    const sizes = [stage, head, foot].map(
      ({ clientWidth, clientHeight }) => `${clientWidth}x${clientHeight}`,
    );
    if (sizes.join() === measured) return false;
    measured = sizes.join();
    width = stage.clientWidth;
    height = stage.clientHeight;
    const top = head.offsetHeight + 8;
    const room = height - top - foot.offsetHeight - 24;
    size = Math.min(room / 2.22, (width * 0.745) / 1.5, 250);
    center = { x: width / 2, y: top + Math.min(room / 2, size * 1.13) };
    sharpness.fit(width, height, 2);
    return true;
  }

  function render() {
    // While it flies in, every side of the card belongs to the first product.
    const frontIndex = landed
      ? wrap(Math.round(turn / FULL_TURN), count)
      : start;
    const backIndex = landed
      ? wrap(Math.floor(turn / FULL_TURN), count)
      : start;
    const front = kitFor(frontIndex);
    const back = kitFor(backIndex);
    if (!front.picture) setPicture(front, waitingPicture(items[frontIndex]));
    if (!front.picture) return;

    const zoom = dive * dive * (3 - 2 * dive);
    const fill = (Math.max(width / 1.5, height / 2) / size) * 1.22;
    const drawn = size * (1 + zoom * (fill - 1));
    const bob = calm ? 0 : Math.sin(time * 1.15) * 0.018;
    const [ca, sa] = [Math.cos(turn + lean.y), Math.sin(turn + lean.y)];
    const [cb, sb] = [Math.cos(lean.x), Math.sin(lean.x)];

    gl.viewport(0, 0, canvas.width, canvas.height);
    const { card, sparks, bricks, paper } = graphics;
    for (const program of [card, sparks]) {
      program.use();
      program.set("uCanvas", [canvas.width, canvas.height]);
      program.set("uCenter", [
        center.x,
        center.y + (height / 2 - center.y) * zoom,
      ]);
      program.set("uRatio", canvas.width / width);
      program.set("uSize", drawn);
      program.set("uDistance", 4.6 - zoom * 1.9);
      program.set("uTime", time);
      program.set("uSwirl", swirl);
      program.set("uSpeed", speed);
      program.set("uDive", zoom);
      program.set("uFrontLight", accent);
      program.set("uPosition", [
        0,
        (bob + entrance.y) * (1 - zoom),
        entrance.z * (1 - zoom),
      ]);
    }

    card.use();
    card.set("uBackLight", backLight);
    card.set("uPulse", pulse);
    card.set("uStrength", front.strength);
    card.set(
      "uLevel",
      Math.max(0, Math.log2(PICTURE_WIDTH / (1.5 * drawn * sharpness.ratio))),
    );
    // Turned around the upright axis, then leaned towards or away from the eye.
    card.set("uTurn", [
      ca,
      sb * sa,
      -cb * sa,
      0,
      cb,
      sb,
      sa,
      -sb * ca,
      cb * ca,
    ]);
    bindTextures(gl, [
      bricks,
      paper,
      front.picture.image,
      front.picture.depth,
      front.label,
      back.back,
    ]);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.ALWAYS);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    graphics.fullscreen.draw();

    // The card hides the sparks behind it, because it wrote its distance.
    sparks.use();
    gl.bindVertexArray(graphics.points);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArrays(gl.POINTS, 0, SPARKS + TRAILS);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  /* ---- Movement ---- */
  function report(byCustomer: boolean) {
    const index = landed ? productAt(turn, count) : start;
    if (index === current) return;
    current = index;
    onChange(index, byCustomer);
  }

  function land() {
    settled = true;
    if (!landed) {
      landed = true;
      options.onLanded();
    }
    void prepare();
    if (calm) return;
    pulse = 0.001;
    sound?.chime();
    vibrate(12);
  }

  function settle(seconds: number) {
    if (calm) {
      turn = goal;
      speed = 0;
    } else {
      const steps = Math.max(1, Math.ceil(seconds / 0.006));
      const h = seconds / steps;
      for (let i = 0; i < steps; i++) {
        const left = goal - turn;
        if (Math.abs(left) > 1.5) {
          speed += (left * 2.6 - speed) * (1 - Math.exp(-h * 14));
        } else {
          speed += (64 * left - 10.5 * speed) * h;
        }
        turn += speed * h;
      }
    }
    if (!settled && Math.abs(goal - turn) < 0.12 && Math.abs(speed) < 2.2) {
      land();
    }
  }

  const loop = createLoop(
    stage,
    (seconds, now) => {
      sharpness.watch(seconds, width, height);
      time += seconds;
      if (mode === "settle" && started) settle(seconds);
      // A finger that stops moving has no speed left to give.
      if (mode === "drag") speed *= Math.exp(-seconds * 6);
      swirl += speed * seconds + seconds * 0.05;
      dive += (diveTo - dive) * (calm ? 1 : 1 - Math.exp(-seconds * 6.5));
      if (Math.abs(diveTo - dive) < 0.002) dive = diveTo;

      // At rest the card sways a little, which is what shows its depth.
      const idle = calm ? 0 : 1 - Math.min(1, Math.abs(speed) / 3);
      const held = mode === "drag" ? 0.2 : 1;
      const follow = 1 - Math.exp(-seconds * 9);
      lean.x +=
        (lean.toX + Math.sin(time * 0.83) * 0.085 * idle - lean.x) * follow;
      lean.y +=
        (lean.toY + Math.sin(time * 0.61) * 0.2 * idle * held - lean.y) *
        follow;
      if (pulse > 0) {
        pulse += seconds * 1.15;
        if (pulse >= 1) pulse = 0;
      }
      entrance.y *= Math.exp(-seconds * 3.2);
      entrance.z *= Math.exp(-seconds * 2.6);
      report(touchedAt > 0);
      const wanted = kits.get(current)?.accent ?? accent;
      const blend = 1 - Math.exp(-seconds * 7);
      const [r, g, b] = accent.map(
        (value, part) => value + (wanted[part] - value) * blend,
      );
      accent = [r, g, b];
      render();

      const wants =
        mode === "drag" ||
        !settled ||
        dive > 0 ||
        now - wokenAt < (calm ? 1200 : 20_000);
      if (wants) sound?.air(Math.abs(speed), turn, dive);
      else sound?.quiet();
      return wants;
    },
    () => {
      if (started) return;
      started = true;
      if (!settled) speed = 9;
      wake();
    },
  );
  let wokenAt = 0;
  function wake() {
    wokenAt = performance.now();
    loop.wake();
  }

  function turnTo(value: number) {
    goal = value;
    mode = "settle";
    settled = false;
    wake();
  }
  function step(by: 1 | -1) {
    touchedAt = performance.now();
    if (!landed) {
      landed = true;
      turn = nearestTurn(turn, goal);
    }
    const from = (settled || mode === "drag" ? turn : goal) / FULL_TURN;
    // From the back of a card, "previous" leads to its own front first.
    turnTo((Math.round(from - by * 0.01) + by) * FULL_TURN);
  }

  /* ---- Fingers ---- */
  type Grab = {
    id: number;
    x: number;
    y: number;
    turn: number;
    onCard: boolean;
    moved: boolean;
    diving: boolean;
    trail: { at: number; turn: number }[];
  };
  let grab: Grab | null = null;
  let holding: ReturnType<typeof setTimeout>;
  const point = (event: PointerEvent) => {
    const box = stage.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  /** Follows the finger outside the section too, unless it just left. */
  function capture(id: number) {
    try {
      stage.setPointerCapture(id);
    } catch {
      // It was lifted a moment ago, and `pointerup` takes care of the rest.
    }
  }

  function startDive() {
    if (!grab || grab.moved) return;
    grab.diving = true;
    // The picture is on the front, so a card on its back turns round first.
    const half = Math.round(turn / HALF_TURN);
    goal = (wrap(half, 2) ? half - 1 : half) * HALF_TURN;
    mode = "settle";
    settled = true;
    diveTo = 1;
    stage.dataset.diving = "";
    options.onDive();
    vibrate(20);
    capture(grab.id);
    wake();
  }

  function release(event: PointerEvent) {
    if (!grab || event.pointerId !== grab.id) return;
    const { diving, moved, onCard, trail, turn: from } = grab;
    grab = null;
    clearTimeout(holding);
    lean.toX = 0;
    lean.toY = 0;
    if (diving) {
      diveTo = 0;
      delete stage.dataset.diving;
      return wake();
    }
    const half = Math.round(turn / HALF_TURN);
    // The browser took the finger over to scroll the page.
    if (event.type === "pointercancel") return turnTo(half * HALF_TURN);
    if (!moved) {
      // A tap turns the card over, and back again.
      const other = wrap(half, 2) ? half - 1 : half + 1;
      return turnTo((onCard ? other : half) * HALF_TURN);
    }
    const seconds = (performance.now() - trail[0].at) / 1000;
    speed =
      seconds > 0.008 ? clamp((turn - trail[0].turn) / seconds, -26, 26) : 0;
    turnTo(restingTurn(from, turn, speed));
  }

  const listening = new AbortController();
  const { signal } = listening;
  stage.addEventListener(
    "pointerdown",
    (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (event.button || grab || target?.closest("a, button")) return;
      const { x, y } = point(event);
      touchedAt = performance.now();
      if (!landed) {
        landed = true;
        turn = nearestTurn(turn, goal);
      }
      grab = {
        id: event.pointerId,
        x,
        y,
        turn,
        onCard:
          Math.abs(x - center.x) < size * 0.8 &&
          Math.abs(y - center.y) < size * 1.03,
        moved: false,
        diving: false,
        trail: [{ at: touchedAt, turn }],
      };
      // A finger stops a spinning card.
      speed = 0;
      mode = "drag";
      if (grab.onCard) holding = setTimeout(startDive, HOLD);
      wake();
    },
    { signal },
  );
  stage.addEventListener(
    "pointermove",
    (event) => {
      if (!grab || event.pointerId !== grab.id) return;
      const { x, y } = point(event);
      const dx = x - grab.x;
      const dy = y - grab.y;
      if (grab.diving) {
        lean.toY = clamp((dx / width) * 1.05, -0.4, 0.4);
        lean.toX = clamp((dy / height) * 1.2, -0.32, 0.32);
        return wake();
      }
      if (!grab.moved) {
        const movement = movementFor(dx, dy, event.pointerType);
        if (!movement) return;
        clearTimeout(holding);
        if (movement === "page") {
          grab = null;
          return turnTo(Math.round(turn / HALF_TURN) * HALF_TURN);
        }
        grab.moved = true;
        grab.x = x;
        grab.y = y;
        capture(event.pointerId);
        return;
      }
      turn = grab.turn + (dx * 2.35) / size;
      lean.toX = clamp((dy / height) * 0.9, -0.35, 0.35);
      grab.trail.push({ at: performance.now(), turn });
      if (grab.trail.length > 6) grab.trail.shift();
      const [oldest] = grab.trail;
      const seconds = Math.max(0.016, (performance.now() - oldest.at) / 1000);
      speed = (turn - oldest.turn) / seconds;
      wake();
    },
    { signal },
  );
  stage.addEventListener("pointerup", release, { signal });
  stage.addEventListener("pointercancel", release, { signal });
  // A long press would open the menu of the browser instead of the picture.
  stage.addEventListener(
    "contextmenu",
    (event) => {
      if (grab) event.preventDefault();
    },
    { signal },
  );
  // Once the card is held or turning, the page must not scroll.
  stage.addEventListener(
    "touchmove",
    (event) => {
      if (event.cancelable && (grab?.diving || grab?.moved)) {
        event.preventDefault();
      }
    },
    { signal, passive: false },
  );

  measure();
  setPicture(kitFor(start), firstPicture);
  report(false);
  if (!calm && !options.seenBefore) {
    // Flies in from below the title with two full turns.
    turn = goal - 2 * FULL_TURN;
    entrance.y = 0.9;
    entrance.z = -1.1;
    settled = false;
  } else {
    landed = true;
  }
  render();
  void prepare();

  let resizing: ReturnType<typeof setTimeout>;
  const resizes = new ResizeObserver(() => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      // A page kept in the background has no size.
      if (stage.clientWidth > 0 && measure()) wake();
    }, 120);
  });
  for (const element of [stage, head, foot]) resizes.observe(element);

  return {
    next: () => step(1),
    previous: () => step(-1),
    setSound(on) {
      sound?.close();
      sound = on ? createSound() : null;
      sound?.chime();
      wake();
    },
    destroy() {
      destroyed = true;
      listening.abort();
      clearTimeout(holding);
      clearTimeout(resizing);
      resizes.disconnect();
      loop.destroy();
      sound?.close();
      delete stage.dataset.diving;
      destroyCanvas();
    },
  };
}

/** A short tick in the hand. Phones without it, such as iPhones, skip it. */
function vibrate(milliseconds: number) {
  if (navigator.userActivation?.hasBeenActive) {
    navigator.vibrate?.(milliseconds);
  }
}
