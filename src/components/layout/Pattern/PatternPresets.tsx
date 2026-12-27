import { useAppContext } from "@/AppContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { hasMarkedSquares } from "@/utils/cards";
import { emptyPattern, isSamePattern, presets } from "@/utils/patterns";
import useSetPattern from "./useSetPattern";

/** The usual patterns with one press. */
export default function PatternPresets() {
  const { bingoCard } = useAppContext();
  const setPattern = useSetPattern();

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Patterns" className="flex flex-wrap gap-2">
        {presets.map(({ name, pattern }) => {
          const chosen = isSamePattern(pattern, bingoCard);
          return (
            <Button
              key={name}
              variant="secondary"
              aria-pressed={chosen}
              className={cn(
                "min-w-12 border-2 px-3",
                chosen ? "border-accent text-title" : "border-transparent",
              )}
              onClick={() => setPattern(pattern)}
            >
              {name}
            </Button>
          );
        })}
        <Button
          variant="ghost"
          className="px-3"
          disabled={!hasMarkedSquares(bingoCard)}
          onClick={() => setPattern(emptyPattern)}
        >
          Clear
        </Button>
      </div>
      <p className="text-ink/80">
        {bingoCard.anyLine
          ? "Any full row, column or diagonal wins. To make your own pattern, press a square."
          : "Or press the squares a player must fill to win."}
      </p>
    </div>
  );
}
