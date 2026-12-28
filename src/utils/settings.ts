import { MAX_EACH } from "./cards.ts";

export const MIN_PAUSE = 1000;
export const MAX_PAUSE = 5000;

/** Volumes go from 0 to 100. */
export type SoundSettings = {
  /** Version 2 has built-in music. */
  version: 2;
  voice: boolean;
  voiceVolume: number;
  shaker: boolean;
  shakerVolume: number;
  music: boolean;
  musicVolume: number;
  celebration: boolean;
  celebrationVolume: number;
  effects: boolean;
  effectsVolume: number;
};

export const defaultSound: SoundSettings = {
  version: 2,
  voice: true,
  voiceVolume: 100,
  shaker: true,
  shakerVolume: 100,
  music: true,
  musicVolume: 40,
  celebration: true,
  celebrationVolume: 80,
  effects: true,
  effectsVolume: 80,
};

export const isVolume = (value: unknown) =>
  typeof value === "number" && value >= 0 && value <= 100;

/** Settings saved by an older version do not have all of them. */
export const fillSound = (saved: Partial<SoundSettings>): SoundSettings => ({
  ...defaultSound,
  ...saved,
  // Before version 2, "off" only meant that no file was chosen.
  ...(saved.version !== 2 && { version: 2, music: true, celebration: true }),
});

export const isSound = (value: unknown) => {
  if (typeof value !== "object" || value === null) return false;
  const sound = fillSound(value);
  return (
    [
      sound.voice,
      sound.shaker,
      sound.music,
      sound.celebration,
      sound.effects,
    ].every((on) => typeof on === "boolean") &&
    [
      sound.voiceVolume,
      sound.shakerVolume,
      sound.musicVolume,
      sound.celebrationVolume,
      sound.effectsVolume,
    ].every(isVolume)
  );
};

export const isPause = (value: unknown) =>
  typeof value === "number" && value >= MIN_PAUSE && value <= MAX_PAUSE;

/** "app": cards made here. "own": players bring theirs, no card features. */
export type CardMode = "own" | "app";
export const isCardMode = (value: unknown) =>
  value === "own" || value === "app";

export const isCardsEach = (value: unknown) =>
  Number.isInteger(value) &&
  (value as number) >= 1 &&
  (value as number) <= MAX_EACH;

export const today = () => {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
};
