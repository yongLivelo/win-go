import { cn } from "@/lib/utils";
import type { PlayerCard } from "@/utils/cards";
import { LETTERS } from "@/utils/letters";

/** One card with squares to tap. */
export default function PlayCard({
  card,
  label,
  marks,
  onPress,
}: {
  card: PlayerCard;
  label: string;
  marks: number[];
  onPress: (number: number) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="frame grid touch-manipulation grid-cols-5 gap-1 p-1.5 text-center font-number text-4xl leading-none"
    >
      {LETTERS.map((letter) => (
        <div
          key={letter}
          data-letter={letter}
          className="rounded-md bg-letter pb-1 pt-2 text-letter-ink"
        >
          {letter}
        </div>
      ))}
      {[0, 1, 2, 3, 4].map((row) =>
        LETTERS.map((letter, col) => {
          const number = card.grid[col][row];
          if (!number) {
            return (
              <div
                key={letter}
                className="daub flex items-center justify-center rounded-md bg-cell pt-1 text-2xl"
              >
                FREE
              </div>
            );
          }
          const marked = marks.includes(number);
          return (
            <button
              key={letter}
              type="button"
              aria-label={`${letter} ${number}`}
              aria-pressed={marked}
              onClick={() => onPress(number)}
              className={cn(
                "h-[7svh] max-h-14 min-h-11 select-none rounded-md bg-cell pt-1 ring-1 ring-inset ring-ink/40 focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-2 focus-visible:outline-white",
                marked && "daub",
              )}
            >
              {number}
            </button>
          );
        }),
      )}
    </div>
  );
}
