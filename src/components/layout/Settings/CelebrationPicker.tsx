import { useState } from "react";
import { PartyPopper } from "lucide-react";
import { useAppContext } from "@/AppContext";
import Celebration from "@/components/layout/BingoDialog/Celebration";
import { Button } from "@/components/ui/button";
import { effects } from "@/utils/effects";

/** Which effects the BINGO! screen shows, with a preview only here. */
export default function CelebrationPicker() {
  const { effects: chosen, setEffects } = useAppContext();
  const [trying, setTrying] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-ink/80">
        Choose as many as you like. Players see them too, and hear them if they
        turned on the sound.
      </p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-3">
        {effects.map(({ id, name, text }) => (
          <label
            key={id}
            className="flex cursor-pointer items-start gap-3 rounded-lg border-2 border-ink/20 bg-board p-3 outline-2 outline-offset-2 outline-white has-[:checked]:border-accent has-[:focus-visible]:outline"
          >
            <input
              type="checkbox"
              className="mt-0.5 size-5 shrink-0 accent-[rgb(var(--accent))]"
              checked={chosen.includes(id)}
              onChange={(event) =>
                setEffects(
                  effects
                    .map((effect) => effect.id)
                    .filter((other) =>
                      other === id
                        ? event.target.checked
                        : chosen.includes(other),
                    ),
                )
              }
            />
            <span>
              <span className="block font-bold">{name}</span>
              <span className="text-sm text-ink/80">{text}</span>
            </span>
          </label>
        ))}
      </div>
      <Button
        variant="secondary"
        className="self-start"
        onClick={() => setTrying(true)}
      >
        <PartyPopper /> Try it
      </Button>
      {trying && (
        <Celebration
          closeLabel="Close the preview"
          onClose={() => setTrying(false)}
        />
      )}
    </div>
  );
}
