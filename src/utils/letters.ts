export const LETTERS = ["B", "I", "N", "G", "O"] as const;

export type Pattern = Record<string, boolean[]>;

export const lettersIn = (pattern: Pattern) =>
  LETTERS.filter((letter) => pattern[letter].includes(true)) as string[];
