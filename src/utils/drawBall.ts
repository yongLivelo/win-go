import { renderBall } from "./renderBall.ts";

/** Picks a random uncalled ball, or undefined when none are left. */
export const drawBall = (enabledLetters: string[], calledBalls: number[]) => {
  const pool = Array.from({ length: 75 }, (_, i) => i + 1).filter(
    (number) =>
      enabledLetters.includes(renderBall(number)) &&
      !calledBalls.includes(number),
  );
  return pool[Math.floor(Math.random() * pool.length)] as number | undefined;
};
