import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
} from "react";
import { useAppContext } from "@/AppContext";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { tracks } from "@/utils/music";
import { MAX_PAUSE, MIN_PAUSE } from "@/utils/settings";

const channels = [
  { id: "voice", label: "Voice", volume: "voiceVolume" },
  { id: "shaker", label: "Shaker", volume: "shakerVolume" },
  { id: "music", label: "Music", volume: "musicVolume" },
  { id: "celebration", label: "BINGO! music", volume: "celebrationVolume" },
  { id: "effects", label: "Effects", volume: "effectsVolume" },
] as const;

/** The Dashboard and the settings both show it, so they must agree. */
const useFileName = (id: keyof typeof tracks) =>
  useSyncExternalStore(tracks[id].subscribe, tracks[id].getName);

/** Auto-call pause, voice, shaker and the music for playing and celebrating. */
export default function SoundControls() {
  const { pause, setPause, sound, setSound } = useAppContext();
  const musicName = useFileName("music");
  const celebrationName = useFileName("celebration");
  const missingFile = {
    voice: false,
    shaker: false,
    music: !musicName,
    celebration: !celebrationName,
    effects: false,
  };

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_3rem] items-center gap-x-4">
      <span>Auto-call pause</span>
      <Slider
        aria-label="Pause between auto calls"
        min={MIN_PAUSE}
        max={MAX_PAUSE}
        step={1000}
        value={[pause]}
        onValueChange={([value]) => setPause(value)}
        className="cursor-pointer"
      />
      <span className="text-right text-sm">{pause / 1000}s</span>
      {channels.map(({ id, label, volume }) => {
        const off = !sound[id] || missingFile[id];
        return (
          <div key={id} className="contents">
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                className="size-5 accent-[rgb(var(--accent))]"
                checked={!off}
                disabled={missingFile[id]}
                onChange={(event) =>
                  setSound({ ...sound, [id]: event.target.checked })
                }
              />
              {label}
            </label>
            <Slider
              aria-label={`${label} volume`}
              min={0}
              max={100}
              step={5}
              value={[sound[volume]]}
              onValueChange={([value]) =>
                setSound({ ...sound, [volume]: value })
              }
              disabled={off}
              className={off ? "opacity-45" : "cursor-pointer"}
            />
            <span className="text-right text-sm">
              {off ? "Off" : `${sound[volume]}%`}
            </span>
          </div>
        );
      })}
      <div className="col-span-3 mt-1 grid gap-3">
        <MusicFile id="music" label="Music while playing" />
        <MusicFile id="celebration" label="Music while celebrating" />
      </div>
    </div>
  );
}

function MusicFile({ id, label }: { id: keyof typeof tracks; label: string }) {
  const { setSound } = useAppContext();
  const name = useFileName(id);
  const [problem, setProblem] = useState("");
  const track = tracks[id];

  useEffect(() => {
    track
      .load()
      .catch(() => setProblem("The saved music could not be opened."));
  }, [track]);

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setProblem(await track.save(file));
    if (track.getName() === file.name)
      setSound((sound) => ({ ...sound, [id]: true }));
  };

  const clear = async () => {
    setSound((sound) => ({ ...sound, [id]: false }));
    await track
      .remove()
      .catch(() => setProblem("The saved music could not be removed."));
  };

  return (
    <div>
      <p className="mb-1 text-sm">{label}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="secondary">
          <label className="cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink">
            {name ? "Change file" : "Choose file"}
            <input
              type="file"
              accept="audio/*"
              aria-label={label}
              className="sr-only"
              onChange={pick}
            />
          </label>
        </Button>
        {name && (
          <>
            <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
            <Button
              variant="ghost"
              aria-label={`Remove ${label.toLowerCase()}`}
              onClick={clear}
            >
              Remove
            </Button>
          </>
        )}
      </div>
      {problem && (
        <p role="alert" className="mt-2 text-sm text-red-200">
          {problem}
        </p>
      )}
    </div>
  );
}
