import { LETTERS, type Pattern } from "./letters.ts";

export const MAX_CARDS = 500;
export const MAX_NAME = 40;
/** The most cards one phone can play at once. */
export const MAX_EACH = 4;

export type PlayerCard = {
  id: number;
  name: string;
  /** 5 columns (B,I,N,G,O), each 5 rows top-to-bottom. Center [2][2] is 0 = FREE. */
  grid: number[][];
  /**
   * Only for players who joined with the invite link: the secret of their phone,
   * the same on all their cards.
   */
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

/** Column and row, both from 0. */
export type Square = [col: number, row: number];

/** `squares` is the pattern, or with "any line" the first or closest line. */
export type VerifyResult =
  | { status: "won"; callNumber: number; ball: number; squares: Square[] }
  | { status: "not-won"; missing: number[]; squares: Square[] }
  | { status: "no-pattern" };

const FIVE = [0, 1, 2, 3, 4];

/** The 5 rows, the 5 columns and the 2 diagonals. */
export const LINES: Square[][] = [
  ...FIVE.map((row) => FIVE.map((col): Square => [col, row])),
  ...FIVE.map((col) => FIVE.map((row): Square => [col, row])),
  FIVE.map((i): Square => [i, i]),
  FIVE.map((i): Square => [i, 4 - i]),
];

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

/**
 * The cards in a list such as "1-5, 8", like the pages in a print window. Empty
 * is all of them, and none when the list is not readable.
 */
export function pickCards(cards: PlayerCard[], list: string) {
  const parts = list.replace(/\s*[-–]\s*/g, "-").match(/[^\s,;]+/g);
  if (!parts) return cards;
  if (!parts.every((part) => /^\d+(-\d+)?$/.test(part))) return [];
  const ranges = parts.map((part) => part.split("-").map(Number));
  return cards.filter(({ id }) =>
    ranges.some(([first, last = first]) => id >= first && id <= last),
  );
}

/** Everybody who joined with the invite link, with the numbers of their cards. */
export function playersIn(cards: PlayerCard[]) {
  const players = new Map<
    string,
    { token: string; name: string; ids: number[] }
  >();
  for (const { id, name, token } of cards) {
    if (!token) continue;
    const player = players.get(token);
    if (player) player.ids.push(id);
    else players.set(token, { token, name, ids: [id] });
  }
  return [...players.values()];
}

/** Gives each of these players `each` cards, and takes the extra ones away. */
export function dealCards(
  cards: PlayerCard[],
  players: { token: string; name: string }[],
  each: number,
): PlayerCard[] {
  const had = new Map(playersIn(cards).map(({ token, ids }) => [token, ids]));
  const kept = cards.filter(
    ({ id, token }) => !token || had.get(token)!.indexOf(id) < each,
  );
  // When there is not enough room for all, everybody gets a first card before
  // anybody gets a second one.
  const missing = Array.from({ length: each }, (_, count) =>
    players.filter(({ token }) => (had.get(token)?.length ?? 0) <= count),
  )
    .flat()
    .slice(0, MAX_CARDS - kept.length)
    .sort((a, b) => players.indexOf(a) - players.indexOf(b));
  if (!missing.length) return kept.length === cards.length ? cards : kept;
  const made = generateCards(missing.length, nextCardId(cards), kept);
  return [
    ...kept,
    ...made.map((card, i) => ({
      ...card,
      name: missing[i].name,
      token: missing[i].token,
    })),
  ];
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

export function hasMarkedSquares(pattern: Pattern): boolean {
  return LETTERS.some((letter) => pattern[letter]?.some(Boolean));
}

/** Every way to win; one that is complete is enough. */
const waysToWin = (pattern: Pattern): Square[][] =>
  pattern.anyLine
    ? LINES
    : [
        LETTERS.flatMap((letter, col) =>
          FIVE.filter((row) => pattern[letter]?.[row]).map(
            (row): Square => [col, row],
          ),
        ),
      ];

/** Lower is better: the earliest win, then the fewest missing numbers. */
const distance = (result: VerifyResult) => {
  if (result.status === "won") return result.callNumber;
  return result.status === "not-won" ? 100 + result.missing.length : Infinity;
};

export function verifyCard(
  card: PlayerCard,
  pattern: Pattern,
  calledBalls: number[],
): VerifyResult {
  let best: VerifyResult = { status: "no-pattern" };
  for (const squares of waysToWin(pattern)) {
    // The free center always counts and is not a number to call.
    const needed = squares
      .filter(([col, row]) => !isFree(col, row))
      .map(([col, row]) => card.grid[col][row]);
    if (!needed.length) continue;
    const missing = needed.filter((number) => !calledBalls.includes(number));
    const last = Math.max(...needed.map((n) => calledBalls.indexOf(n)));
    const result: VerifyResult = missing.length
      ? { status: "not-won", missing, squares }
      : {
          status: "won",
          callNumber: last + 1,
          ball: calledBalls[last],
          squares,
        };
    if (distance(result) < distance(best)) best = result;
  }
  return best;
}

/** The card that has won, or else the one with the fewest missing numbers. */
export const closestCard = (
  cards: PlayerCard[],
  pattern: Pattern,
  calledBalls: number[],
) => {
  const far = (card: PlayerCard) =>
    distance(verifyCard(card, pattern, calledBalls));
  return cards.reduce((best, card) => (far(card) < far(best) ? card : best));
};

/**
 * How many players need one more number, or none. Those who need none stay in,
 * so the count never drops and gives away that somebody has won.
 */
export const countClose = (
  cards: PlayerCard[],
  pattern: Pattern,
  calledBalls: number[],
) =>
  new Set(
    cards
      .filter((card) => {
        const result = verifyCard(card, pattern, calledBalls);
        return (
          result.status === "won" ||
          (result.status === "not-won" && result.missing.length === 1)
        );
      })
      .map(({ id, token }) => token ?? id),
  ).size;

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
