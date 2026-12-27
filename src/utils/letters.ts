export const LETTERS = ["B", "I", "N", "G", "O"] as const;

export type Letter = (typeof LETTERS)[number];

/** `anyLine`: every square is marked, and one full line of them is enough. */
export type Pattern = Record<Letter, boolean[]> & { anyLine?: true };

export const lettersIn = (pattern: Pattern) =>
  LETTERS.filter((letter) => pattern[letter].includes(true)) as string[];
