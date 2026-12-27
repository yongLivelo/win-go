/** What can happen on the BINGO! screen. The organizer mixes them freely. */
export const effects = [
  { id: "confetti", name: "Confetti", text: "Falling paper" },
  { id: "fireworks", name: "Fireworks", text: "Rockets, with bangs" },
  { id: "balloons", name: "Balloons", text: "Rising to the top" },
  { id: "streamers", name: "Streamers", text: "Curling ribbons" },
  { id: "sparks", name: "Golden rain", text: "Glittering sparks" },
  { id: "lights", name: "Party lights", text: "Moving color beams" },
  { id: "horns", name: "Party horns", text: "Sound only" },
  { id: "drums", name: "Drum roll", text: "Sound only" },
  { id: "cheer", name: "Cheering", text: "Sound only" },
] as const;

export type EffectId = (typeof effects)[number]["id"];

export const defaultEffects: EffectId[] = ["confetti", "fireworks", "horns"];

export const isEffects = (value: unknown): value is EffectId[] =>
  Array.isArray(value) &&
  new Set(value).size === value.length &&
  value.every((id) => effects.some((effect) => effect.id === id));

/** Rocket number n bursts at this second, on the screen and in the sound. */
export const FIRST_BURST = 0.9;
export const BURST_EVERY = 0.7;
