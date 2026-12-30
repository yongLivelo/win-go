import { LETTERS } from "./letters.ts";
import { renderBall } from "./renderBall.ts";
import { handAt, makeTumblers, RADIUS, tumble } from "./tumble.ts";

const COUNT = 14;
const STEP = 1 / 120;
/** The shaking gets wilder for this long, about as long as the shaker plays. */
const BUILD_UP = 2.3;
/** Seconds after the burst until the last spark is gone. */
const END = 1.3;
const FADE = 0.2;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** Goes a little too far and comes back. */
const easeOutBack = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

const colorOf = (element: Element | null, name: string) =>
  (element && getComputedStyle(element).getPropertyValue(name).trim()) ||
  "234 189 84";
const rgb = (color: string, alpha = 1) => `rgb(${color} / ${alpha})`;

/**
 * A cage over `slot`, the place of the big ball, shakes until `burst`. All of
 * it stays inside the canvas. `onEnd` runs when nothing is left to draw.
 */
export const startShow = (
  canvas: HTMLCanvasElement,
  slot: Element,
  numbers: number[],
  onEnd: () => void,
) => {
  const context = canvas.getContext("2d")!;
  const accent = colorOf(document.documentElement, "--accent");
  const letters = Object.fromEntries(
    LETTERS.map((letter) => [
      letter,
      colorOf(document.querySelector(`[data-letter="${letter}"]`), "--letter"),
    ]),
  );
  const balls = makeTumblers(COUNT).map((ball, i) => ({
    ...ball,
    number: numbers[i % numbers.length],
  }));
  /** In cage sizes, from its center. */
  let sparks: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    color: string;
  }[] = [];
  let color = accent;
  let since = -1;
  let leaving = -1;
  let time = 0;
  let owed = 0;
  let last = performance.now();

  const paintBall = (picture: HTMLCanvasElement, number: number) => {
    const letter = renderBall(number);
    const radius = picture.width / 2;
    const paint = picture.getContext("2d")!;
    paint.translate(radius, radius);
    const body = paint.createRadialGradient(
      -radius * 0.3,
      -radius * 0.4,
      radius * 0.1,
      0,
      0,
      radius,
    );
    body.addColorStop(0, "#fff");
    body.addColorStop(0.25, rgb(letters[letter]));
    body.addColorStop(0.7, rgb(letters[letter]));
    // Not color-mix(): older phones throw on it here, and the page goes blank.
    const dark = letters[letter]
      .split(" ")
      .map((part) => Math.round(Number(part) * 0.4));
    body.addColorStop(1, rgb(dark.join(" ")));
    paint.fillStyle = body;
    paint.beginPath();
    paint.arc(0, 0, radius - 1, 0, 7);
    paint.fill();
    paint.fillStyle = "#fffdf6";
    paint.beginPath();
    paint.arc(0, 0, radius * 0.68, 0, 7);
    paint.fill();
    paint.fillStyle = "#14100c";
    paint.textAlign = "center";
    paint.textBaseline = "middle";
    const font = '"Bebas Neue", "Number Fallback", sans-serif';
    paint.font = `${radius * 0.42}px ${font}`;
    paint.fillText(letter, 0, -radius * 0.36);
    paint.font = `${radius * 0.84}px ${font}`;
    paint.fillText(String(number), 0, radius * 0.19);
  };
  // Painted once and then copied: painting all of them each frame is slow.
  const pictures = new Map<number, HTMLCanvasElement>();
  for (const { number } of balls) {
    const picture = document.createElement("canvas");
    picture.width = picture.height = 144;
    paintBall(picture, number);
    pictures.set(number, picture);
  }

  const circle = (x: number, y: number, radius: number) => {
    context.beginPath();
    context.arc(x, y, Math.max(0, radius), 0, 7);
  };

  const draw = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    const area = canvas.getBoundingClientRect();
    const box = slot.getBoundingClientRect();
    const scale = devicePixelRatio;
    const width = Math.round(area.width * scale);
    const height = Math.round(area.height * scale);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, area.width, area.height);

    time += dt;
    if (since >= 0) since += dt;
    if (leaving >= 0) leaving += dt;
    if (since >= END || leaving >= FADE) {
      context.clearRect(0, 0, area.width, area.height);
      onEnd();
      return;
    }

    const open = since >= 0;
    const build = clamp(time / BUILD_UP);
    const burst = open ? clamp(since / 0.3) : 0;
    const visible = leaving < 0 ? 1 : 1 - clamp(leaving / FADE);
    // Room for the glow and the jolts inside the canvas.
    const cage = box.width * 0.44;
    const hand = handAt(time);
    const jolt = open ? 0 : cage * 0.05 * build;
    const x = box.x - area.x + box.width / 2 + (hand.x / 45) * jolt;
    const y = box.y - area.y + box.height / 2 + (hand.y / 60) * jolt;
    const size =
      cage * (0.7 + 0.3 * easeOutBack(clamp(time / 0.3))) * (1 + burst * 0.5);

    if (burst < 1) {
      context.globalAlpha = visible * (1 - burst);
      const reach = size * (1.08 + build * 0.3);
      const light = context.createRadialGradient(x, y, size * 0.9, x, y, reach);
      light.addColorStop(0, rgb(accent, 0.4 + build * 0.6));
      light.addColorStop(1, rgb(accent, 0));
      context.fillStyle = light;
      circle(x, y, reach);
      context.fill();
      const glass = context.createRadialGradient(
        x - size * 0.3,
        y - size * 0.4,
        0,
        x,
        y,
        size,
      );
      glass.addColorStop(0, "rgb(70 62 50)");
      glass.addColorStop(0.6, "rgb(20 16 12)");
      glass.addColorStop(1, "rgb(5 4 3)");
      context.fillStyle = glass;
      circle(x, y, size);
      context.fill();
    }

    if (open) {
      for (const ball of balls) {
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.angle += dt * 9;
      }
    } else {
      for (owed += dt; owed >= STEP; owed -= STEP) {
        tumble(balls, time - owed, STEP, 0.8 + build);
      }
    }
    const unit = open ? cage : size;
    context.save();
    if (!open) {
      circle(x, y, size);
      context.clip();
    }
    // Two fading copies behind a fast ball look like speed. All of them come
    // first, so they never cover a number.
    for (const back of [0.03, 0.015, 0]) {
      context.globalAlpha =
        visible * (back ? 0.22 : 1) * (1 - clamp(since / 0.45));
      const radius = RADIUS * unit;
      for (const ball of balls) {
        context.save();
        context.translate(
          x + (ball.x - ball.vx * back) * unit,
          y + (ball.y - ball.vy * back) * unit,
        );
        context.rotate(ball.angle);
        context.drawImage(
          pictures.get(ball.number)!,
          -radius,
          -radius,
          2 * radius,
          2 * radius,
        );
        context.restore();
      }
    }
    context.restore();

    // The rim and the shine of the glass, in front of the balls.
    if (burst < 1) {
      context.globalAlpha = visible * (1 - burst);
      context.strokeStyle = rgb(accent);
      context.lineWidth = cage * 0.05;
      circle(x, y, size);
      context.stroke();
      context.lineWidth = cage * 0.06;
      context.lineCap = "round";
      context.strokeStyle = "rgb(255 255 255 / 0.35)";
      context.beginPath();
      context.arc(x, y, size * 0.86, 3.5, 4.4);
      context.stroke();
    }

    if (open) {
      const ring = clamp(since / 0.55);
      context.globalAlpha = 1 - ring;
      context.strokeStyle = rgb(color);
      context.lineWidth = cage * 0.16 * (1 - ring) + 1;
      circle(x, y, cage * (0.9 + ring * 1.3));
      context.stroke();
      context.globalAlpha = 1 - clamp((since - 0.5) / (END - 0.5));
      for (const spark of sparks) {
        spark.vy += 5 * dt;
        spark.vx *= 1 - 1.5 * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        context.fillStyle = spark.color;
        circle(x + spark.x * cage, y + spark.y * cage, spark.size * cage);
        context.fill();
      }
    }
    context.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  };
  let frame = requestAnimationFrame(draw);

  return {
    /** The cage opens, and `number` is there. */
    burst: (number: number) => {
      since = 0;
      color = letters[renderBall(number)];
      for (const ball of balls) {
        const distance = Math.hypot(ball.x, ball.y) || 1;
        ball.vx = (ball.x / distance) * 6;
        ball.vy = (ball.y / distance) * 6;
      }
      // From the edge outwards, so they never cover the number.
      sparks = Array.from({ length: 90 }, (_, i) => {
        const angle = Math.random() * 2 * Math.PI;
        const speed = 0.8 + Math.random() * 3.5;
        return {
          x: Math.cos(angle),
          y: Math.sin(angle),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1,
          size: 0.015 + Math.random() * 0.04,
          color: [rgb(color), rgb(accent), "#fff"][i % 3],
        };
      });
    },
    /** No ball comes out. */
    leave: () => {
      leaving = 0;
    },
    stop: () => cancelAnimationFrame(frame),
  };
};
