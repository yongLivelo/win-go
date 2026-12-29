import { useEffect, useRef } from "react";
import { useBoard } from "@/BoardContext";
import { startShow } from "@/utils/drawShow";
import { renderBall } from "@/utils/renderBall";

/** The balls tumble in a cage over the big ball, until the next one is out. */
export default function DrawShow() {
  const { calledBalls, shaking, enabledLetters } = useBoard();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const show = useRef<ReturnType<typeof startShow> | null>(null);
  const wasShaking = useRef(false);
  const before = useRef(0);

  useEffect(() => {
    // Other news also comes with a new list of balls; only the shaking counts.
    if (shaking === wasShaking.current) return;
    wasShaking.current = shaking;
    if (!shaking) {
      if (calledBalls.length > before.current) {
        show.current?.burst(calledBalls[calledBalls.length - 1]);
      } else show.current?.leave();
      return;
    }

    show.current?.stop();
    show.current = null;
    before.current = calledBalls.length;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current!;
    const left = Array.from({ length: 75 }, (_, i) => i + 1)
      .filter(
        (number) =>
          enabledLetters.includes(renderBall(number)) &&
          !calledBalls.includes(number),
      )
      .sort(() => Math.random() - 0.5);
    if (!left.length) return;
    show.current = startShow(
      canvas,
      canvas.previousElementSibling!,
      left,
      () => {
        show.current = null;
      },
    );
  }, [shaking, calledBalls, enabledLetters]);

  useEffect(() => () => show.current?.stop(), []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 size-full"
    />
  );
}
