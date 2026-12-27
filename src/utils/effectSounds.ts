import { BURST_EVERY, FIRST_BURST, type EffectId } from "./effects.ts";

/** Everything is planned on the audio clock at once, so no timer can lag. */
const createKit = (context: BaseAudioContext, output: AudioNode) => {
  const noise = context.createBuffer(
    1,
    context.sampleRate * 2,
    context.sampleRate,
  );
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  /** Loud after `attack` seconds, silent again at `length`. */
  const envelope = (
    at: number,
    peak: number,
    attack: number,
    length: number,
  ) => {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    gain.connect(output);
    return gain;
  };

  const hiss = (
    at: number,
    type: BiquadFilterType,
    [from, to]: [number, number],
    [peak, attack, length]: [number, number, number],
  ) => {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    source.connect(filter).connect(envelope(at, peak, attack, length));
    source.start(at, Math.random());
    source.stop(at + length);
  };

  const tone = (
    at: number,
    type: OscillatorType,
    [from, to]: [number, number],
    [peak, attack, length]: [number, number, number],
  ) => {
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + length);
    source.connect(envelope(at, peak, attack, length));
    source.start(at);
    source.stop(at + length);
  };

  return { hiss, tone };
};
type Kit = ReturnType<typeof createKit>;

const fireworks = ({ hiss, tone }: Kit, start: number) => {
  for (let i = 0; i < 18; i++) {
    const launch = start + i * BURST_EVERY;
    const burst = launch + FIRST_BURST;
    tone(launch, "sine", [700, 2200], [0.04, 0.2, FIRST_BURST]);
    hiss(burst, "lowpass", [1400, 90], [0.9, 0.005, 0.9]);
    tone(burst, "sine", [110, 35], [0.6, 0.005, 0.5]);
    hiss(burst + 0.15, "highpass", [5000, 8000], [0.12, 0.02, 0.8]);
  }
};

const horns = ({ tone }: Kit, start: number) => {
  const blasts = [
    [0.7, 0.16],
    [0.92, 0.16],
    [1.14, 0.16],
    [1.4, 1.1],
  ];
  for (const [at, length] of blasts) {
    for (const note of [466, 587, 698]) {
      const pitch: [number, number] = [note, note * 0.94];
      tone(start + at, "sawtooth", pitch, [0.16, 0.02, length]);
    }
  }
};

const drums = ({ hiss, tone }: Kit, start: number) => {
  const roll = 1.5;
  for (let at = 0; at < roll; at += 0.05) {
    const peak = 0.08 + (at / roll) * 0.3;
    hiss(start + at, "bandpass", [900, 500], [peak * 2, 0.003, 0.08]);
  }
  tone(start + roll, "sine", [130, 45], [0.8, 0.005, 0.5]);
  hiss(start + roll, "highpass", [4000, 6000], [0.35, 0.005, 1.8]);
};

const cheer = ({ hiss, tone }: Kit, start: number) => {
  hiss(start + 0.4, "bandpass", [700, 1100], [0.5, 1, 6]);
  for (let i = 0; i < 160; i++) {
    const at = start + 0.5 + Math.random() * 5;
    const pitch = 900 + Math.random() * 1400;
    hiss(at, "bandpass", [pitch, pitch], [0.35, 0.002, 0.05]);
  }
  for (let i = 0; i < 8; i++) {
    const at = start + 0.5 + Math.random() * 3.5;
    const pitch = 500 + Math.random() * 500;
    tone(at, "triangle", [pitch, pitch * 1.7], [0.08, 0.15, 0.6]);
  }
};

const sounds: Partial<Record<EffectId, (kit: Kit, start: number) => void>> = {
  fireworks,
  horns,
  drums,
  cheer,
};

/** Plays the sounds of the effects once. Returns a way to stop them. */
export const playEffects = (
  context: BaseAudioContext,
  output: AudioNode,
  shown: readonly EffectId[],
) => {
  // Several loud sounds together would crackle without it.
  const limiter = context.createDynamicsCompressor();
  const volume = context.createGain();
  volume.gain.value = 0.7;
  limiter.connect(volume).connect(output);
  const kit = createKit(context, limiter);
  for (const id of shown) sounds[id]?.(kit, context.currentTime + 0.05);
  return () => volume.disconnect();
};
