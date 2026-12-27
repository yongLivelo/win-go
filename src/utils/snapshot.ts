import { themes } from "../themes.ts";
import { isEffects, type EffectId } from "./effects.ts";
import { LETTERS, type Pattern } from "./letters.ts";

export const MAX_TITLE = 80;
export const MAX_PRIZE = 40;

/** The first ones are enough for one screen, and keep the snapshot small. */
export const MAX_WINNERS = 20;

export type Winner = { id: number; name: string };

/** Everything all players may see. Cards, reports and history never go in. */
export type Snapshot = {
  /** False until the organizer starts the game. */
  started: boolean;
  title: string;
  theme: string;
  pattern: Pattern;
  calledBalls: number[];
  /** The winners to show, only from Celebrate until it is closed. */
  celebrating: Winner[] | null;
  effects: EffectId[];
  /** Changes with every new game, so phones know when to clear their marks. */
  round: number;
  /** False when players bring their own cards. */
  joinable: boolean;
  /** What this game is played for, or "". */
  prize: string;
  /** How many players are close to BINGO!, or null when that is not shown. */
  close: number | null;
};

export const isBallList = (value: unknown): value is number[] =>
  Array.isArray(value) &&
  new Set(value).size === value.length &&
  value.every((ball) => Number.isInteger(ball) && ball >= 1 && ball <= 75);

export const isRound = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const hasOnly = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).length === keys.length &&
  keys.every((key) => key in value);

export const isPattern = (value: unknown): value is Pattern =>
  isObject(value) &&
  (!("anyLine" in value) || value.anyLine === true) &&
  hasOnly(value, value.anyLine ? [...LETTERS, "anyLine"] : LETTERS) &&
  LETTERS.every((letter) => {
    const column = value[letter];
    return (
      Array.isArray(column) &&
      column.length === 5 &&
      column.every((marked) =>
        value.anyLine ? marked === true : typeof marked === "boolean",
      )
    );
  });

const isWinners = (value: unknown): value is Winner[] =>
  Array.isArray(value) &&
  value.length <= MAX_WINNERS &&
  value.every(
    (winner) =>
      isObject(winner) &&
      hasOnly(winner, ["id", "name"]) &&
      Number.isInteger(winner.id) &&
      typeof winner.name === "string",
  );

const KEYS = [
  "started",
  "title",
  "theme",
  "pattern",
  "calledBalls",
  "celebrating",
  "effects",
  "round",
  "joinable",
  "prize",
  "close",
] as const;

/** Any extra or wrong field fails, so private data cannot slip through. */
export const isSnapshot = (value: unknown): value is Snapshot =>
  isObject(value) &&
  hasOnly(value, KEYS) &&
  typeof value.started === "boolean" &&
  typeof value.title === "string" &&
  value.title.length <= MAX_TITLE &&
  themes.some(({ id }) => id === value.theme) &&
  isPattern(value.pattern) &&
  isBallList(value.calledBalls) &&
  (value.celebrating === null || isWinners(value.celebrating)) &&
  isEffects(value.effects) &&
  isRound(value.round) &&
  typeof value.joinable === "boolean" &&
  typeof value.prize === "string" &&
  value.prize.length <= MAX_PRIZE &&
  (value.close === null || isRound(value.close));
