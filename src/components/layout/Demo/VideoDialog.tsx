import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** A video that starts at once, for the organizer and on the phones. */
export default function VideoDialog({
  title,
  url,
  upright,
  onClose,
  children,
}: {
  title: string;
  url: string;
  /** For a video made for phones. */
  upright?: boolean;
  onClose: () => void;
  /** More buttons, before Close. */
  children?: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => dialogRef.current?.showModal(), []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label={title}
      // Never higher than the window, with room for the row of buttons.
      className={cn(
        "dialog max-h-[96dvh] overflow-auto",
        upright
          ? "max-w-[min(95vw,max(18rem,calc((96dvh-7rem)*9/16)))]"
          : "max-w-[min(80rem,95vw,calc((96dvh-7rem)*16/9))]",
      )}
    >
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto font-title text-2xl text-title">{title}</h2>
          {children}
          {/* Not a submit button: on the phones it is inside the join form. */}
          <Button type="button" onClick={() => dialogRef.current?.close()}>
            Close
          </Button>
        </div>
        {failed && (
          <p role="alert" className="rounded-md bg-red-950 p-3 text-red-100">
            The video could not be played. Refresh this page and try again.
          </p>
        )}
        <video
          key={url}
          src={url}
          controls
          autoPlay
          playsInline
          onError={() => setFailed(true)}
          className={cn(
            "w-full rounded-lg bg-black",
            upright ? "aspect-[9/16]" : "aspect-video",
          )}
        />
      </div>
    </dialog>
  );
}
