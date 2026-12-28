import { useState } from "react";
import { CirclePlay } from "lucide-react";
import url from "@/assets/how-to-play.mp4";
import VideoDialog from "@/components/layout/Demo/VideoDialog";
import { Button } from "@/components/ui/button";

/** A short video for players, only offered while they wait for the game. */
export default function HowToPlay() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
        <CirclePlay /> How to play
      </Button>
      {open && (
        <VideoDialog
          title="How to play"
          url={url}
          upright
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
