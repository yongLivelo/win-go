import { useEffect, useRef, useState } from "react";
import { CirclePlay, Download } from "lucide-react";
import demoUrl from "@/assets/demo.mp4";
import { Button } from "@/components/ui/button";
import { duckMusic } from "@/utils/music";

function DemoDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => dialogRef.current?.showModal(), []);
  // The music of a running game goes quiet, so the voice stays clear.
  useEffect(() => {
    duckMusic(true);
    return () => duckMusic(false);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label="Demo video"
      // Never higher than the window, with room for the row of buttons.
      className="dialog max-h-[96vh] max-w-[min(80rem,95vw,calc((96vh-7rem)*16/9))] overflow-auto"
    >
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto font-title text-2xl text-title">
            How Win Go works
          </h2>
          <Button asChild variant="secondary">
            <a href={demoUrl} download="win-go-demo.mp4">
              <Download /> Save video
            </a>
          </Button>
          <Button onClick={() => dialogRef.current?.close()}>Close</Button>
        </div>
        {failed && (
          <p role="alert" className="rounded-md bg-red-950 p-3 text-red-100">
            The video could not be played. Refresh this page and try again.
          </p>
        )}
        <video
          src={demoUrl}
          controls
          autoPlay
          playsInline
          onError={() => setFailed(true)}
          className="aspect-video w-full rounded-lg bg-black"
        />
      </div>
    </dialog>
  );
}

/** The button for the video in src/assets/demo.mp4. */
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
