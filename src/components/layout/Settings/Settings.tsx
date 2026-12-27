import { useRef } from "react";
import { Settings as Gear } from "lucide-react";
import { Button } from "@/components/ui/button";
import CelebrationPicker from "./CelebrationPicker";
import SoundControls from "./SoundControls";
import ThemePicker from "./ThemePicker";

export default function Settings() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <Button
        variant="secondary"
        className="px-2"
        onClick={() => dialogRef.current?.showModal()}
      >
        <Gear /> Settings
      </Button>
      <dialog
        ref={dialogRef}
        aria-label="Settings"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="dialog max-h-[95vh] max-w-xl overflow-auto"
      >
        <div className="flex flex-col gap-6 p-6">
          <h2 className="font-title text-3xl text-title">Settings</h2>
          <ThemePicker />
          <section>
            <h3 className="mb-1 font-bold">Calling and sound</h3>
            <SoundControls />
          </section>
          <section>
            <h3 className="mb-1 font-bold">Celebration</h3>
            <CelebrationPicker />
          </section>
          <p className="text-sm text-ink/80">
            Change the title and the pattern right on the game screen. The date,
            the cards and the public address are on the Dashboard tab.
          </p>
          <Button onClick={() => dialogRef.current?.close()}>Done</Button>
        </div>
      </dialog>
    </>
  );
}
