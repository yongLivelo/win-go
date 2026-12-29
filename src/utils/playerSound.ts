import type { Snapshot } from "./snapshot";

type Game = Pick<Snapshot, "calledBalls" | "shaking" | "celebrating">;
export type PlayerSound = number | "shake" | "bingo" | "stop" | null;

/** The music for the display. As on the PC, one goes on when the other is off. */
export const musicFor = ({
  started,
  celebrating,
  music,
}: Pick<Snapshot, "started" | "celebrating" | "music">) => {
  if (!started) return null;
  if (celebrating && music.celebrating) return "celebrating";
  return music.playing ? "playing" : null;
};

/** What a phone plays after an update: only news, never the past. */
export const soundFor = (before: Game | null, after: Game): PlayerSound => {
  if (!before) return null;
  if (!after.celebrating !== !before.celebrating) {
    return after.celebrating ? "bingo" : "stop";
  }
  const balls = after.calledBalls.length;
  if (balls > before.calledBalls.length) return after.calledBalls[balls - 1];
  if (balls < before.calledBalls.length) return "stop";
  if (after.shaking === before.shaking) return null;
  return after.shaking ? "shake" : "stop";
};
