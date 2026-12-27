import type { Snapshot } from "./snapshot";

type Game = Pick<Snapshot, "calledBalls" | "celebrating">;
export type PlayerSound = number | "bingo" | "stop" | null;

/** What a phone plays after an update: only news, never the past. */
export const soundFor = (before: Game | null, after: Game): PlayerSound => {
  if (!before) return null;
  if (!after.celebrating !== !before.celebrating) {
    return after.celebrating ? "bingo" : "stop";
  }
  const balls = after.calledBalls.length;
  if (balls > before.calledBalls.length) return after.calledBalls[balls - 1];
  return balls < before.calledBalls.length ? "stop" : null;
};
