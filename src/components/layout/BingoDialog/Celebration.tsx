import { useEffect, useRef } from "react";
import { useAppContext } from "@/AppContext";
import { Button } from "@/components/ui/button";
import { setCelebrationTime } from "@/utils/music";
import { playBingo, stopEffects } from "@/utils/sound";
import BingoSplash from "./BingoSplash";

export default function Celebration({
  closeLabel = "Back to the game",
  onClose,
}: {
  closeLabel?: string;
  onClose: () => void;
}) {
  const { effects } = useAppContext();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  useEffect(() => {
    setCelebrationTime(true);
    void playBingo(effects);
    return () => {
      stopEffects();
      setCelebrationTime(false);
    };
  }, [effects]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label="Bingo"
      className="h-screen max-h-none w-screen max-w-none bg-page p-0 text-ink"
    >
      <BingoSplash effects={effects}>
        <Button size="lg" onClick={() => dialogRef.current?.close()}>
          {closeLabel}
        </Button>
      </BingoSplash>
    </dialog>
  );
}
