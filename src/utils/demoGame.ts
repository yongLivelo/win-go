import type { PlayerCard } from "./cards.ts";

/** The pretend game in the demo. Ana's second row is full on the last ball. */
export const demoCard: PlayerCard = {
  id: 1,
  name: "Ana",
  grid: [
    [2, 9, 6, 14, 5],
    [19, 20, 24, 21, 16],
    [45, 41, 0, 31, 39],
    [54, 53, 46, 58, 51],
    [72, 67, 68, 74, 61],
  ],
};
export const demoBalls = [20, 33, 67, 9, 53, 48, 41];
export const demoPrize = "Grocery basket";
