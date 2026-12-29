import { allUrls, bingoUrl, callUrl, shakeUrl } from "@/utils/clips";
import type { EffectId } from "@/utils/effects";
import { playEffects } from "@/utils/effectSounds";
import { audioContext as context, duckMusic } from "@/utils/music";
import { renderBall } from "@/utils/renderBall";
import { defaultSound, type SoundSettings } from "@/utils/settings";
import { timeout } from "@/utils/timeout";

let settings = defaultSound;
const voiceGain = context.createGain();
const shakerGain = context.createGain();
const effectsGain = context.createGain();
voiceGain.connect(context.destination);
shakerGain.connect(context.destination);
effectsGain.connect(context.destination);

export const setSound = (sound: SoundSettings) => {
  settings = sound;
  voiceGain.gain.value = sound.voice ? sound.voiceVolume / 100 : 0;
  shakerGain.gain.value = sound.shaker ? sound.shakerVolume / 100 : 0;
  effectsGain.gain.value = sound.effects ? sound.effectsVolume / 100 : 0;
};

const clips = new Map<string, Promise<AudioBuffer>>();
/** In milliseconds, once a clip is loaded. */
const lengths = new Map<string, number>();

const loadClip = (url: string) => {
  const loaded = clips.get(url);
  if (loaded) return loaded;
  const clip = fetch(url)
    .then((response) => response.arrayBuffer())
    .then((data) => context.decodeAudioData(data));
  clips.set(url, clip);
  clip.then(
    ({ duration }) => lengths.set(url, duration * 1000),
    // Forget a failed download so the next call tries again.
    () => clips.delete(url),
  );
  return clip;
};

// Decode everything up front so calls start at once, even if the server stops.
allUrls.forEach(loadClip);

/** Rejects if the clip can't start within 1.5s or never ends. */
const playClip = async (url: string, output: GainNode, signal: AbortSignal) => {
  const buffer = await Promise.race([
    Promise.all([loadClip(url), context.resume()]).then(([clip]) => clip),
    timeout(1500).then(() => {
      throw new Error(`Clip was not ready: ${url}`);
    }),
  ]);
  if (signal.aborted) return;

  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(output);
  const ended = new Promise<boolean>((resolve) => {
    source.onended = () => resolve(true);
  });
  signal.addEventListener("abort", () => source.stop());
  source.start();
  const finished = await Promise.race([
    ended,
    timeout(buffer.duration * 1000 + 1000),
  ]);
  if (!finished) {
    source.stop();
    throw new Error(`Clip never ended: ${url}`);
  }
};

const speak = async (text: string, signal: AbortSignal) => {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.volume = voiceGain.gain.value;
  utterance.voice = speechSynthesis.getVoices()[0] ?? null;
  const ended = new Promise<boolean>((resolve) => {
    utterance.onend = () => resolve(true);
    utterance.onerror = () => resolve(true);
  });
  signal.addEventListener("abort", () => speechSynthesis.cancel());
  speechSynthesis.speak(utterance);
  // Browsers sometimes never fire onend, which would block every later call.
  const finished = await Promise.race([ended, timeout(5000)]);
  if (!finished) speechSynthesis.cancel();
};

const say = async (url: string, text: string, signal: AbortSignal) => {
  if (!settings.voice) return;
  try {
    await playClip(url, voiceGain, signal);
  } catch (error) {
    console.warn("Could not play the voice clip", error);
    if (!signal.aborted) await speak(text, signal);
  }
};

let current = new AbortController();

/** Stops the sounds already playing; their promise resolves at once. */
const takeOver = (play: (signal: AbortSignal) => Promise<void>) => {
  current.abort();
  current = new AbortController();
  const { signal } = current;
  const stopped = new Promise<void>((resolve) => {
    signal.addEventListener("abort", () => resolve());
  });
  duckMusic(true);
  return Promise.race([play(signal), stopped])
    .catch((error) => console.warn("Could not play the sound", error))
    .finally(() => {
      if (!signal.aborted) duckMusic(false);
    });
};

let shaking = false;

/** False when stopShaker or another sound stopped it, so no ball comes out. */
export const playShaker = async () => {
  let finished = false;
  shaking = true;
  await takeOver(async (signal) => {
    try {
      if (settings.shaker) await playClip(shakeUrl, shakerGain, signal);
    } catch (error) {
      console.warn("Could not play the shaker sound", error);
    }
    finished = !signal.aborted;
  });
  shaking = false;
  return finished;
};

/** Leaves a number that is already being said alone. */
export const stopShaker = () => {
  if (!shaking) return;
  current.abort();
  duckMusic(false);
};

export const playCall = (number: number) =>
  takeOver((signal) =>
    say(callUrl(number), `${renderBall(number)} ${number}`, signal),
  );

/** How long playShaker and playCall should take, in milliseconds. */
export const callLength = (number: number) =>
  (settings.shaker ? (lengths.get(shakeUrl) ?? 0) : 0) +
  (settings.voice ? (lengths.get(callUrl(number)) ?? 0) : 0);

export let stopEffects = () => {};

export const playBingo = (effects: readonly EffectId[]) => {
  stopEffects();
  stopEffects = playEffects(context, effectsGain, effects);
  return takeOver((signal) => say(bingoUrl, "Bingo!", signal));
};
