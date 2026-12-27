import { useEffect, useRef, useState } from "react";
import { bingoUrl, callUrl, shakeUrl } from "@/utils/clips";
import { playEffects } from "@/utils/effectSounds";
import { soundFor } from "@/utils/playerSound";
import type { Snapshot } from "@/utils/snapshot";

const clips = new Map<string, Promise<AudioBuffer>>();

const load = (context: AudioContext, url: string) => {
  const loaded = clips.get(url);
  if (loaded) return loaded;
  const clip = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`Status ${response.status}`);
      return response.arrayBuffer();
    })
    .then((data) => context.decodeAudioData(data));
  clips.set(url, clip);
  // Forget a failed download so the next call tries again.
  clip.catch(() => clips.delete(url));
  return clip;
};

/** Plays the calls on a phone. Browsers allow that only after a tap. */
export default function useSound(game: Snapshot | null) {
  const [on, setOn] = useState(false);
  const context = useRef<AudioContext>();
  const stop = useRef(() => {});
  const before = useRef<Snapshot | null>(null);

  const play = async (audio: AudioContext, urls: string[]) => {
    stop.current();
    let stopped = false;
    let source: AudioBufferSourceNode | undefined;
    stop.current = () => {
      stopped = true;
      source?.stop();
    };
    // Loaded together, so a slow connection leaves no gap between them.
    const buffers = await Promise.all(urls.map((url) => load(audio, url)));
    for (const buffer of buffers) {
      if (stopped) return;
      source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      const ended = new Promise((resolve) => {
        source!.onended = resolve;
      });
      source.start();
      await ended;
    }
  };

  useEffect(() => {
    if (!game) return;
    const sound = soundFor(before.current, game);
    before.current = game;
    const audio = context.current;
    if (!on || !audio || sound === null) return;
    if (sound === "stop") return stop.current();
    const urls = sound === "bingo" ? [bingoUrl] : [shakeUrl, callUrl(sound)];
    play(audio, urls).catch((error) =>
      console.warn("Could not play the sound", error),
    );
    if (sound === "bingo") {
      const stopVoice = stop.current;
      const stopEffects = playEffects(audio, audio.destination, game.effects);
      stop.current = () => {
        stopVoice();
        stopEffects();
      };
    }
  }, [game, on]);

  const toggle = async () => {
    if (on) {
      stop.current();
      setOn(false);
      await context.current?.suspend();
      return;
    }
    // Without this, an iPhone in silent mode plays nothing.
    const { audioSession } = navigator as { audioSession?: { type: string } };
    if (audioSession) audioSession.type = "playback";

    let audio = context.current;
    if (!audio) {
      const created = new AudioContext();
      // A phone call or the lock screen can stop it; then offer the tap again.
      created.onstatechange = () => setOn(created.state === "running");
      audio = context.current = created;
    }
    await audio.resume();
    setOn(true);
    // The shaker also tells the player that the sound works.
    await play(audio, [shakeUrl]);
  };

  return {
    on,
    toggle: () =>
      void toggle().catch((error) =>
        console.warn("Could not turn on the sound", error),
      ),
  };
}
