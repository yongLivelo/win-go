import { themes } from "../themes.ts";
import { isEffects, type EffectId } from "./effects.ts";
import { LETTERS, type Pattern } from "./letters.ts";

export const MAX_TITLE = 80;

/** Everything players may see. Cards, names, winners and history never go in. */
export type Snapshot = {
  /** False until the organizer finalizes the event. */
  started: boolean;
  title: string;
  theme: string;
  pattern: Pattern;
  calledBalls: number[];
  celebrating: boolean;
  effects: EffectId[];
};

export const isBallList = (value: unknown): value is number[] =>
  Array.isArray(value) &&
  new Set(value).size === value.length &&
  value.every((ball) => Number.isInteger(ball) && ball >= 1 && ball <= 75);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const hasOnly = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).length === keys.length &&
  keys.every((key) => key in value);

export const isPattern = (value: unknown): value is Pattern =>
  isObject(value) &&
  hasOnly(value, LETTERS) &&
  Object.values(value).every(
    (column) =>
      Array.isArray(column) &&
      column.length === 5 &&
      column.every((marked) => typeof marked === "boolean"),
  );

const KEYS = [
  "started",
  "title",
  "theme",
  "pattern",
  "calledBalls",
  "celebrating",
  "effects",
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
  typeof value.celebrating === "boolean" &&
  isEffects(value.effects);
