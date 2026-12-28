import { useEffect, useState } from "react";
import { CirclePlay, Download } from "lucide-react";
import demoUrl from "@/assets/demo.mp4";
import playerUrl from "@/assets/how-to-play.mp4";
import { Button } from "@/components/ui/button";
import { duckMusic } from "@/utils/music";
import VideoDialog from "./VideoDialog";

const videos = {
  organizer: {
    title: "How Win Go works",
    url: demoUrl,
    file: "win-go-demo.mp4",
    other: "player",
    otherLabel: "Video for players",
  },
  player: {
    title: "How to play",
    url: playerUrl,
    file: "how-to-play-bingo.mp4",
    other: "organizer",
    otherLabel: "Video for you",
  },
} as const;

function DemoDialog({ onClose }: { onClose: () => void }) {
  const [shown, setShown] = useState<keyof typeof videos>("organizer");
  const { title, url, file, other, otherLabel } = videos[shown];

  // The music of a running game goes quiet, so the video stays clear.
  useEffect(() => {
    duckMusic(true);
    return () => duckMusic(false);
  }, []);

  return (
    <VideoDialog
      title={title}
      url={url}
      upright={shown === "player"}
      onClose={onClose}
    >
      <Button variant="secondary" onClick={() => setShown(other)}>
        <CirclePlay /> {otherLabel}
      </Button>
      <Button asChild variant="secondary">
        <a href={url} download={file}>
          <Download /> Save video
        </a>
      </Button>
    </VideoDialog>
  );
}

/** The button for the videos in src/assets. */
export default function Demo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        className="justify-self-end px-3"
        onClick={() => setOpen(true)}
      >
        <CirclePlay /> Watch demo
      </Button>
      {open && <DemoDialog onClose={() => setOpen(false)} />}
    </>
  );
}
