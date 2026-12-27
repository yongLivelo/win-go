import { LETTERS, type Pattern } from "./letters.ts";

export const MAX_CARDS = 500;
export const MAX_NAME = 40;

export type PlayerCard = {
  id: number;
  name: string;
  /** 5 columns (B,I,N,G,O), each 5 rows top-to-bottom. Center [2][2] is 0 = FREE. */
  grid: number[][];
  /** Only for players who joined with the invite link: the secret of their phone. */
  token?: string;
};

export const isToken = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{32}$/.test(value);

/** On one line, and without invisible characters that hide a double name. */
export const cleanName = (name: string) =>
  name
    .normalize("NFKC")
    .replace(/\s/g, " ")
    .replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, "")
    .replace(/ +/g, " ")
    .trim();

export const isSameName = (a: string, b: string) =>
  cleanName(a).toLowerCase() === cleanName(b).toLowerCase();

export type VerifyResult =
  | { status: "won"; callNumber: number; ball: number }
  | { status: "not-won"; missing: number[] }
  | { status: "no-pattern" };

const COL_MIN = [1, 16, 31, 46, 61];

const isFree = (col: number, row: number) => col === 2 && row === 2;

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function columnNumbers(col: number): number[] {
  const min = COL_MIN[col];
  return Array.from({ length: 15 }, (_, i) => min + i);
}

/** The 24 real numbers of a card in B..O, row-major by column then row, excluding FREE. */
function signature(grid: number[][]): string {
  const parts: number[] = [];
  for (let col = 0; col < 5; col++) {
    for (let row = 0; row < 5; row++) {
      if (!isFree(col, row)) parts.push(grid[col][row]);
    }
  }
  return parts.join(",");
}

export function generateCards(
  count: number,
  startId: number,
  existing: PlayerCard[] = [],
): PlayerCard[] {
  const seen = new Set(existing.map((c) => signature(c.grid)));
  const cards: PlayerCard[] = [];
  let attempts = 0;
  // 75-ball card space is enormous; collisions are effectively impossible, but guard anyway.
  const maxAttempts = count * 200;
  while (cards.length < count) {
    if (++attempts > maxAttempts) {
      throw new Error("Could not generate unique cards");
    }
    const grid: number[][] = [];
    for (let col = 0; col < 5; col++) {
      const picks = shuffle(columnNumbers(col)).slice(0, 5);
      grid[col] = picks.map((n, row) => (isFree(col, row) ? 0 : n));
    }
    const sig = signature(grid);
    if (seen.has(sig)) continue;
    seen.add(sig);
    cards.push({ id: startId + cards.length, name: "", grid });
  }
  return cards;
}

export const nextCardId = (cards: PlayerCard[]) =>
  Math.max(0, ...cards.map(({ id }) => id)) + 1;

/** Makes a card for everybody who joined and does not have one yet. */
export function addPlayers(
  cards: PlayerCard[],
  joined: { token: string; name: string }[],
): PlayerCard[] {
  const players = joined.filter(
    ({ token }) => !cards.some((card) => card.token === token),
  );
  if (!players.length) return cards;
  const made = generateCards(players.length, nextCardId(cards), cards);
  return [...cards, ...made.map((card, i) => ({ ...card, ...players[i] }))];
}

export function isPlayerCards(value: unknown): value is PlayerCard[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<number>();
  for (const item of value) {
    if (!item || typeof item !== "object") return false;
    const c = item as Record<string, unknown>;
    if (!Number.isInteger(c.id) || (c.id as number) < 1) return false;
    if (ids.has(c.id as number)) return false;
    ids.add(c.id as number);
    if (typeof c.name !== "string") return false;
    if (c.token !== undefined && !isToken(c.token)) return false;
    if (!Array.isArray(c.grid) || c.grid.length !== 5) return false;
    for (let col = 0; col < 5; col++) {
      const column = (c.grid as unknown[])[col];
      if (!Array.isArray(column) || column.length !== 5) return false;
      const min = COL_MIN[col];
      const max = min + 14;
      const seen = new Set<number>();
      for (let row = 0; row < 5; row++) {
        const n = column[row];
        if (!Number.isInteger(n)) return false;
        if (isFree(col, row)) {
          if (n !== 0) return false;
        } else {
          if (n < min || n > max) return false;
          if (seen.has(n as number)) return false;
          seen.add(n as number);
        }
      }
    }
  }
  return true;
}

export function cardNumberAt(
  card: PlayerCard,
  letter: string,
  row: number,
): number {
  const col = LETTERS.indexOf(letter as (typeof LETTERS)[number]);
  return card.grid[col][row];
}

function requiredNumbers(card: PlayerCard, pattern: Pattern): number[] {
  const needed: number[] = [];
  for (let col = 0; col < 5; col++) {
    const letter = LETTERS[col];
    const marks = pattern[letter];
    if (!Array.isArray(marks)) continue;
    for (let row = 0; row < 5; row++) {
      if (!marks[row]) continue;
      if (isFree(col, row)) continue; // free always counts, not a number to call
      needed.push(card.grid[col][row]);
    }
  }
  return needed;
}

export function hasMarkedSquares(pattern: Pattern): boolean {
  return LETTERS.some((letter) => pattern[letter]?.some(Boolean));
}

export function verifyCard(
  card: PlayerCard,
  pattern: Pattern,
  calledBalls: number[],
): VerifyResult {
  const needed = requiredNumbers(card, pattern);
  if (needed.length === 0) return { status: "no-pattern" };
  let lastIndex = -1;
  const missing: number[] = [];
  for (const n of needed) {
    const idx = calledBalls.indexOf(n);
    if (idx === -1) missing.push(n);
    else if (idx > lastIndex) lastIndex = idx;
  }
  if (missing.length > 0) return { status: "not-won", missing };
  return {
    status: "won",
    callNumber: lastIndex + 1,
    ball: calledBalls[lastIndex],
  };
}

export function winningCards(
  cards: PlayerCard[],
  pattern: Pattern,
  calledBalls: number[],
): { card: PlayerCard; callNumber: number; ball: number }[] {
  const wins: { card: PlayerCard; callNumber: number; ball: number }[] = [];
  for (const card of cards) {
    const res = verifyCard(card, pattern, calledBalls);
    if (res.status === "won") {
      wins.push({ card, callNumber: res.callNumber, ball: res.ball });
    }
  }
  wins.sort((a, b) => a.callNumber - b.callNumber || a.card.id - b.card.id);
  return wins;
}

export function cardLabel(card: PlayerCard): string {
  const num = `Card No. ${String(card.id).padStart(3, "0")}`;
  const name = card.name.trim();
  return name ? `${num} (${name})` : num;
}

export function formatCardNumber(id: number): string {
  return `No. ${String(id).padStart(3, "0")}`;
}
