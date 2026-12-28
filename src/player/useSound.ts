import { useEffect, useRef, useState } from "react";
import celebratingUrl from "@/assets/music/celebrating.mp3";
import playingUrl from "@/assets/music/playing.mp3";
import { bingoUrl, callUrl, shakeUrl } from "@/utils/clips";
import { playEffects } from "@/utils/effectSounds";
import { musicFor, soundFor } from "@/utils/playerSound";
import type { Snapshot } from "@/utils/snapshot";

const tracks = { playing: playingUrl, celebrating: celebratingUrl };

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

/**
 * Plays the calls, and on the display also the music. Browsers allow that only
 * after a tap.
 */
export default function useSound(game: Snapshot | null, withMusic: boolean) {
  const [on, setOn] = useState(false);
  const context = useRef<AudioContext>();
  const stop = useRef(() => {});
  const before = useRef<Snapshot | null>(null);
  const musicGain = useRef<GainNode>();
  const [ducked, setDucked] = useState(false);
  const track = on && withMusic && game ? musicFor(game) : null;
  const level = track && game ? game.music[track] / 100 : 0;

  useEffect(() => {
    const audio = context.current;
    if (!track || !audio) return;
    const gain = audio.createGain();
    gain.gain.value = 0;
    gain.connect(audio.destination);
    musicGain.current = gain;
    const source = audio.createBufferSource();
    source.loop = true;
    source.connect(gain);
    let stopped = false;
    load(audio, tracks[track]).then(
      (buffer) => {
        if (stopped) return;
        source.buffer = buffer;
        source.start();
      },
      (error) => console.warn("Could not play the music", error),
    );
    return () => {
      stopped = true;
      source.disconnect();
      if (source.buffer) source.stop();
      gain.disconnect();
    };
  }, [track]);

  // Quieter while a ball is called, as on the PC.
  useEffect(() => {
    if (!track || !context.current) return;
    musicGain.current?.gain.setTargetAtTime(
      level * (ducked ? 0.2 : 1),
      context.current.currentTime,
      0.15,
    );
  }, [track, level, ducked]);

  const play = async (audio: AudioContext, urls: string[]) => {
    stop.current();
    let stopped = false;
    let source: AudioBufferSourceNode | undefined;
    stop.current = () => {
      stopped = true;
      source?.stop();
      setDucked(false);
    };
    setDucked(true);
    try {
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
    } finally {
      if (!stopped) setDucked(false);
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
