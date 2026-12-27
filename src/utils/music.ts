import celebratingUrl from "@/assets/music/celebrating.mp3";
import playingUrl from "@/assets/music/playing.mp3";

/** The organizer's own music files are kept in IndexedDB. */
const STORE = "files";

export const audioContext = new AudioContext();

let ducked = false;
let celebrating = false;
let inGame = false;

const withStore = <T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
) =>
  new Promise<T>((resolve, reject) => {
    const opening = indexedDB.open("win-go", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const database = opening.result;
      const transaction = database.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => {
        database.close();
        resolve(request.result);
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error);
      };
    };
  });

const canPlay = (file: File) =>
  new Promise<boolean>((resolve) => {
    const probe = new Audio(URL.createObjectURL(file));
    const done = (answer: boolean) => () => {
      URL.revokeObjectURL(probe.src);
      resolve(answer);
    };
    probe.onloadedmetadata = done(true);
    probe.onerror = done(false);
  });

const createTrack = (
  key: string,
  builtInUrl: string,
  hasTurn: () => boolean,
) => {
  const gain = audioContext.createGain();
  gain.connect(audioContext.destination);
  const audio = new Audio();
  audio.loop = true;
  audioContext.createMediaElementSource(audio).connect(gain);

  let on = false;
  let volume = 0;
  let name = "";
  let loading: Promise<void> | undefined;
  const listeners = new Set<() => void>();

  const ready = () => on && Boolean(audio.src);

  const update = () => {
    const level = (volume / 100) * (ducked ? 0.2 : 1);
    gain.gain.setTargetAtTime(level, audioContext.currentTime, 0.15);
    if (!ready() || !hasTurn()) {
      audio.pause();
    } else if (audio.paused) {
      void audioContext.resume();
      // Browsers refuse sound before the first click; that click tries again.
      audio.play().catch(() => {});
    }
  };

  /** Without a name it is the built-in music. */
  const setAudio = (file: Blob, newName = "") => {
    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(file);
    name = newName;
    listeners.forEach((listener) => listener());
    updateAll();
  };

  // Held in memory, so it keeps playing even if the server stops.
  const loadBuiltIn = async () => {
    const response = await fetch(builtInUrl);
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const file = await response.blob();
    // The organizer may have chosen a file in the meantime.
    if (!name) setAudio(file);
  };

  const load = async () => {
    try {
      const file = await withStore<File | undefined>("readonly", (store) =>
        store.get(key),
      );
      if (file) return setAudio(file, file.name);
    } catch (error) {
      await loadBuiltIn();
      throw error;
    }
    await loadBuiltIn();
  };

  return {
    update,
    ready,
    restart: () => {
      audio.currentTime = 0;
    },
    /** The name of the organizer's own file, or "" for the built-in music. */
    getName: () => name,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    load: () => (loading ??= load()),
    /** Returns the problem in words, or "" when it worked. */
    save: async (file: File) => {
      if (!(await canPlay(file))) return "This browser cannot play that file.";
      setAudio(file, file.name);
      loading = Promise.resolve();
      try {
        await withStore("readwrite", (store) => store.put(file, key));
        return "";
      } catch (error) {
        console.warn("Could not save the music", error);
        return "The music works now, but could not be saved for after a refresh.";
      }
    },
    remove: async () => {
      name = "";
      listeners.forEach((listener) => listener());
      loading = Promise.resolve();
      await Promise.all([
        loadBuiltIn(),
        withStore("readwrite", (store) => store.delete(key)),
      ]);
    },
    set: (isOn: boolean, newVolume: number) => {
      on = isOn;
      volume = newVolume;
      updateAll();
    },
  };
};

const celebration = createTrack(
  "celebration",
  celebratingUrl,
  () => celebrating,
);
// Goes on during BINGO! when the celebration music is off.
const music = createTrack(
  "music",
  playingUrl,
  () => inGame && (!celebrating || !celebration.ready()),
);
export const tracks = { music, celebration };

const updateAll = () => {
  music.update();
  celebration.update();
};
window.addEventListener("pointerdown", updateAll);
window.addEventListener("keydown", updateAll);

/** The music while playing waits until the event is finalized. */
export const setInGame = (isInGame: boolean) => {
  inGame = isInGame;
  updateAll();
};

/** Swaps the playing music for the celebration music, from its start. */
export const setCelebrationTime = (isCelebrating: boolean) => {
  if (isCelebrating && !celebrating) celebration.restart();
  celebrating = isCelebrating;
  updateAll();
};

/** Quieter while a ball is called. */
export const duckMusic = (isDucked: boolean) => {
  ducked = isDucked;
  updateAll();
};
