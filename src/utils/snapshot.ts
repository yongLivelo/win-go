import { themes } from "../themes.ts";
import { isEffects, type EffectId } from "./effects.ts";
import { MAX_NAME } from "./cards.ts";
import { LETTERS, type Pattern } from "./letters.ts";
import { isVolume } from "./settings.ts";

export const MAX_TITLE = 80;
export const MAX_PRIZE = 40;

/** The first ones are enough for one screen, and keep the snapshot small. */
export const MAX_WINNERS = 20;

/** The newest ones, enough to fill a TV. */
export const MAX_LOBBY = 60;

export type Winner = { id: number; name: string };

/** Everything all players may see. Cards, reports and history never go in. */
export type Snapshot = {
  /** False until the organizer starts the game. */
  started: boolean;
  title: string;
  theme: string;
  pattern: Pattern;
  calledBalls: number[];
  /** While the balls shake. The next number stays secret until it is over. */
  shaking: boolean;
  /** The winners to show, only from Celebrate until it is closed. */
  celebrating: Winner[] | null;
  /** Who called BINGO! and waits for a check. Never tells if it is right. */
  claims: Winner[];
  effects: EffectId[];
  /** How loud the music on the display is, from 0 (off) to 100. */
  music: { playing: number; celebrating: number };
  /** Changes with every new game, so phones know when to clear their marks. */
  round: number;
  /** False when players bring their own cards. */
  joinable: boolean;
  /** Whether somebody new can join right now. */
  joinOpen: boolean;
  /** Who joined, newest first, only until the game starts. */
  lobby: { count: number; names: string[] } | null;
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

const isLobby = (value: unknown): value is Snapshot["lobby"] =>
  isObject(value) &&
  hasOnly(value, ["count", "names"]) &&
  isRound(value.count) &&
  Array.isArray(value.names) &&
  value.names.length <= Math.min(MAX_LOBBY, value.count) &&
  value.names.every(
    (name) => typeof name === "string" && name.length <= MAX_NAME,
  );

const KEYS = [
  "started",
  "title",
  "theme",
  "pattern",
  "calledBalls",
  "shaking",
  "celebrating",
  "claims",
  "effects",
  "music",
  "round",
  "joinable",
  "joinOpen",
  "lobby",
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
  typeof value.shaking === "boolean" &&
  (value.celebrating === null || isWinners(value.celebrating)) &&
  isWinners(value.claims) &&
  isEffects(value.effects) &&
  isObject(value.music) &&
  hasOnly(value.music, ["playing", "celebrating"]) &&
  Object.values(value.music).every(isVolume) &&
  isRound(value.round) &&
  typeof value.joinable === "boolean" &&
  typeof value.joinOpen === "boolean" &&
  (value.lobby === null || isLobby(value.lobby)) &&
  typeof value.prize === "string" &&
  value.prize.length <= MAX_PRIZE &&
  (value.close === null || isRound(value.close));
