import type { Pattern } from "./letters.ts";

const make = (marked: (col: number, row: number) => boolean): Pattern => {
  const [B, I, N, G, O] = [0, 1, 2, 3, 4].map((col, _, rows) =>
    rows.map((row) => marked(col, row)),
  );
  return { B, I, N, G, O };
};

export const emptyPattern = make(() => false);

/** The patterns with their own button on the Dashboard. */
export const presets: { name: string; pattern: Pattern }[] = [
  { name: "Any line", pattern: { ...make(() => true), anyLine: true } },
  {
    name: "Four corners",
    pattern: make((col, row) => col % 4 === 0 && row % 4 === 0),
  },
  { name: "X", pattern: make((col, row) => col === row || col + row === 4) },
  { name: "Full card", pattern: make(() => true) },
];

export const isSamePattern = (a: Pattern, b: Pattern) =>
  JSON.stringify(a) === JSON.stringify(b);
