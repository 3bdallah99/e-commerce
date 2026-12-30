import {
  createSheet,
  type Fonts,
  fitLines,
  gameFont,
  STAMP_COLORS,
} from "./pictures";
import type { DiscoverItem } from "./types";

/** Everything here is drawn as if the card were 600 by 800. */
const WIDTH = 600;
const HEIGHT = 800;
/** Prints are kept a little smaller to save memory on phones. */
const SCALE = 0.85;

type Color = (name: string) => string;

function createPrint() {
  const { canvas, context } = createSheet(WIDTH * SCALE, HEIGHT * SCALE);
  context.scale(SCALE, SCALE);
  context.direction = "rtl";
  return { canvas, context };
}

/** The pointed yellow sticker of the store, centred on the given point. */
function drawPrice(
  context: CanvasRenderingContext2D,
  price: string,
  center: (width: number) => number,
  y: number,
  color: Color,
  fonts: Fonts,
) {
  const { size } = fitLines(context, price, {
    width: 400,
    lines: 1,
    from: 66,
    to: 30,
    font: (value) => `${value}px ${fonts.display}`,
  });
  const width = context.measureText(price).width + 84;
  const height = size * 1.36;
  const sticker = () => {
    context.beginPath();
    context.moveTo(-width / 2, 0);
    context.lineTo(-width / 2 + 30, -height / 2);
    context.lineTo(width / 2, -height / 2);
    context.lineTo(width / 2, height / 2);
    context.lineTo(-width / 2 + 30, height / 2);
    context.closePath();
    context.fill();
  };
  context.save();
  context.translate(center(width), y);
  context.rotate(-0.055);
  context.translate(6, 8);
  context.fillStyle = color("--ink");
  sticker();
  context.translate(-6, -8);
  context.fillStyle = color("--tag");
  sticker();
  context.fillStyle = color("--ink");
  context.textAlign = "center";
  context.fillText(price, 11, 5);
  context.restore();
}

/** What floats above the picture: the stamp, the game and the price. */
export function printLabel(item: DiscoverItem, color: Color, fonts: Fonts) {
  const { canvas, context } = createPrint();
  const shade = context.createLinearGradient(0, 560, 0, HEIGHT);
  shade.addColorStop(0, "rgba(12, 9, 20, 0)");
  shade.addColorStop(1, "rgba(12, 9, 20, 0.72)");
  context.fillStyle = shade;
  context.fillRect(0, 560, WIDTH, 240);

  if (item.badge) {
    const [back, front] = STAMP_COLORS[item.badgeColor];
    const { lines } = fitLines(context, item.badge, {
      width: 400,
      lines: 1,
      from: 36,
      to: 24,
      font: (size) => `${size}px ${fonts.display}`,
    });
    const width = context.measureText(lines[0]).width + 38;
    context.save();
    context.translate(548, 74);
    context.rotate(0.05);
    context.fillStyle = color(back);
    context.beginPath();
    context.roundRect(-width, -28, width, 56, 9);
    context.fill();
    context.fillStyle = color(front);
    context.textAlign = "center";
    context.fillText(lines[0], -width / 2, 3);
    context.restore();
  }

  // Without a picture the game's name already fills the card.
  if (item.gameTitle && item.picture) {
    const family = gameFont(fonts, item.gameTitle);
    const { lines } = fitLines(context, item.gameTitle, {
      width: 470,
      lines: 1,
      from: 46,
      to: 26,
      font: (size) => `${size}px ${family}`,
    });
    context.save();
    context.direction = family === fonts.spray ? "ltr" : "rtl";
    context.textAlign = "left";
    context.translate(54, 622);
    context.rotate(-0.05);
    context.shadowColor = color("--ink");
    context.shadowBlur = 18;
    context.fillStyle = "#fff";
    // Twice, so the shadow is dark enough on a bright picture.
    context.fillText(lines[0], 0, 0);
    context.fillText(lines[0], 0, 0);
    context.restore();
  }

  drawPrice(context, item.price, (width) => 552 - width / 2, 712, color, fonts);
  return canvas;
}

/** The other side of the card, with what a customer asks first. */
export function printBack(
  item: DiscoverItem,
  logo: HTMLImageElement | null,
  color: Color,
  fonts: Fonts,
) {
  const { canvas, context } = createPrint();
  const back = context.createRadialGradient(300, 250, 20, 300, 330, 560);
  back.addColorStop(0, color("--brand"));
  back.addColorStop(0.55, color("--brand-deep"));
  back.addColorStop(1, color("--ink-2"));
  context.fillStyle = back;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  if (logo) {
    const width = logo.naturalWidth || 1;
    const height = logo.naturalHeight || 1;
    const scale = Math.min(300 / width, 166 / height);
    context.drawImage(
      logo,
      300 - (width * scale) / 2,
      146 - (height * scale) / 2,
      width * scale,
      height * scale,
    );
  }

  const { lines, size } = fitLines(context, item.name, {
    width: 470,
    lines: 2,
    from: 36,
    to: 24,
    font: (value) => `700 ${value}px ${fonts.body}`,
  });
  context.fillStyle = color("--bone");
  context.textAlign = "center";
  const first = lines.length > 1 ? 300 : 322;
  for (const [index, line] of lines.entries()) {
    context.fillText(line, 300, first + index * size * 1.55);
  }

  const rows = [
    ["المنصة", item.platform],
    ["المدة", item.duration],
    ["التسليم", item.delivery],
    ["التوفر", item.availability],
  ];
  let y = 424;
  context.strokeStyle = "rgba(244, 238, 225, 0.32)";
  context.lineWidth = 2.5;
  for (const [label, value] of rows) {
    if (!value) continue;
    context.setLineDash([9, 8]);
    context.beginPath();
    context.moveTo(70, y - 27);
    context.lineTo(530, y - 27);
    context.stroke();
    context.setLineDash([]);
    context.font = `500 27px ${fonts.body}`;
    context.fillStyle = color("--lilac");
    context.textAlign = "right";
    context.fillText(`${label}`, 528, y + 2);
    const text = fitLines(context, value, {
      width: 350,
      lines: 1,
      from: 28,
      to: 20,
      font: (value_) => `700 ${value_}px ${fonts.body}`,
    });
    context.fillStyle = color("--bone");
    context.textAlign = "left";
    context.fillText(text.lines[0], 72, y + 2);
    y += 54;
  }

  drawPrice(context, item.price, () => 300, 700, color, fonts);
  return canvas;
}
