import { useEffect, useRef } from "react";
import { BURST_EVERY, FIRST_BURST, type EffectId } from "@/utils/effects";

const COLORS = ["#ef4444", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6", "#fff"];
const TURN = Math.PI * 2;

/** Always the same number from 0 to 1 for the same piece and property. */
const random = (piece: number, property: number) => {
  const value = Math.sin(piece * 12.9898 + property * 78.233) * 43758.5453;
  return value - Math.floor(value);
};
const colorOf = (piece: number) => COLORS[piece % COLORS.length];

type Draw = (
  context: CanvasRenderingContext2D,
  seconds: number,
  width: number,
  height: number,
) => void;

const confetti: Draw = (context, t, width, height) => {
  for (let i = 0; i < 180; i++) {
    const fallen = random(i, 1) + t * (0.2 + random(i, 2) * 0.25);
    // Starts above the screen, so it does not pop up everywhere at once.
    if (fallen < 1) continue;
    const size = 8 + random(i, 3) * 10;
    const angle = random(i, 4) * 6 + t * 2.5;
    context.save();
    context.translate(
      random(i, 5) * width + Math.sin(angle) * 20,
      ((fallen % 1) * 1.1 - 0.05) * height,
    );
    context.rotate(angle);
    context.fillStyle = colorOf(i);
    context.fillRect(0, 0, size, size / 2);
    context.restore();
  }
};

const fireworks: Draw = (context, t, width, height) => {
  const glow = 1.8;
  const first = Math.max(0, Math.floor((t - FIRST_BURST - glow) / BURST_EVERY));
  for (let i = first; i * BURST_EVERY < t; i++) {
    const age = t - i * BURST_EVERY - FIRST_BURST;
    const x = (0.12 + random(i, 1) * 0.76) * width;
    const top = (0.12 + random(i, 2) * 0.35) * height;
    context.fillStyle = colorOf(i);
    if (age < 0) {
      const left = -age / FIRST_BURST;
      const y = top + (height - top) * left * left;
      for (let j = 0; j < 8; j++) {
        context.globalAlpha = 1 - j / 8;
        context.fillRect(x - 2, y + j * 9, 4, 8);
      }
    } else if (age < glow) {
      const reach = Math.min(width, height) * (0.2 + random(i, 3) * 0.14);
      const spread = reach * (1 - Math.exp(-3 * age));
      context.globalAlpha = 1 - age / glow;
      for (let j = 0; j < 70; j++) {
        const angle = random(j, i) * TURN;
        const distance = spread * Math.sqrt(random(j, i + 0.5));
        context.beginPath();
        context.arc(
          x + Math.cos(angle) * distance,
          top + Math.sin(angle) * distance + 45 * age * age,
          3.5,
          0,
          TURN,
        );
        context.fill();
      }
    }
    context.globalAlpha = 1;
  }
};

const balloons: Draw = (context, t, width, height) => {
  const size = Math.max(26, Math.min(width, height) * 0.055);
  for (let i = 0; i < 16; i++) {
    const risen = (t * (0.1 + random(i, 1) * 0.08) - random(i, 2) * 0.8) % 1.4;
    if (risen < 0) continue;
    const x = random(i, 3) * width + Math.sin(t + i) * 15;
    const y = height * (1.15 - risen);
    context.strokeStyle = "#ffffff80";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(x, y + size * 1.2);
    context.quadraticCurveTo(x + 10, y + size * 2, x, y + size * 3);
    context.stroke();
    context.fillStyle = colorOf(i);
    context.beginPath();
    context.ellipse(x, y, size, size * 1.2, 0, 0, TURN);
    context.fill();
    context.fillStyle = "#ffffff59";
    context.beginPath();
    context.ellipse(
      x - size * 0.35,
      y - size * 0.5,
      size * 0.16,
      size * 0.3,
      0.5,
      0,
      TURN,
    );
    context.fill();
  }
};

const streamers: Draw = (context, t, width, height) => {
  context.lineWidth = 7;
  context.lineCap = "round";
  for (let i = 0; i < 16; i++) {
    const fallen = (t * (0.22 + random(i, 1) * 0.15) - random(i, 2)) % 1.5;
    if (fallen < 0) continue;
    context.strokeStyle = colorOf(i);
    context.beginPath();
    for (let j = 0; j <= 30; j++) {
      context.lineTo(
        random(i, 3) * width + Math.sin(j * 0.55 + t * 3 + i) * 16,
        fallen * height - j * height * 0.012,
      );
    }
    context.stroke();
  }
};

const sparks: Draw = (context, t, width, height) => {
  for (let i = 0; i < 160; i++) {
    const fallen = t * (0.25 + random(i, 1) * 0.3) - random(i, 2);
    if (fallen < 0) continue;
    context.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 5 + i));
    context.fillStyle = i % 3 ? "#ffd76a" : "#fff6d5";
    context.fillRect(
      random(i, 3) * width,
      (fallen % 1) * height,
      2.5,
      8 + random(i, 4) * 14,
    );
  }
  context.globalAlpha = 1;
};

const lights: Draw = (context, t, width, height) => {
  const length = Math.hypot(width, height);
  context.globalAlpha = Math.min(1, t) * 0.22;
  for (let i = 0; i < 5; i++) {
    const angle = Math.PI / 2 + Math.sin(t * (0.5 + i * 0.09) + i * 1.7) * 0.7;
    const x = ((i + 0.5) / 5) * width;
    context.fillStyle = colorOf(i);
    context.beginPath();
    context.moveTo(x, -10);
    context.lineTo(
      x + Math.cos(angle - 0.09) * length,
      Math.sin(angle - 0.09) * length,
    );
    context.lineTo(
      x + Math.cos(angle + 0.09) * length,
      Math.sin(angle + 0.09) * length,
    );
    context.fill();
  }
  context.globalAlpha = 1;
};

// From back to front.
const layers: [EffectId, Draw][] = [
  ["lights", lights],
  ["fireworks", fireworks],
  ["sparks", sparks],
  ["balloons", balloons],
  ["streamers", streamers],
  ["confetti", confetti],
];

/** Full-screen effects for as long as it is mounted. */
export function Effects({ shown }: { shown: readonly EffectId[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const key = shown.join();

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current!;
    const context = canvas.getContext("2d")!;
    const ids = key.split(",");
    const active = layers.filter(([id]) => ids.includes(id));
    const start = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      const seconds = Math.max(0, now - start) / 1000;
      canvas.width = innerWidth;
      canvas.height = innerHeight;
      for (const [, layer] of active) {
        layer(context, seconds, canvas.width, canvas.height);
      }
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [key]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}
