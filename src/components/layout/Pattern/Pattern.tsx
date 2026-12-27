import { useBoard } from "@/BoardContext";
import { cn } from "@/lib/utils";
import { LETTERS, type Letter } from "@/utils/letters";
import useLine from "./useLine";

/** The winning pattern; its squares are buttons only when it can be changed. */
export default function Pattern({
  onToggle,
}: {
  onToggle?: (letter: Letter, index: number) => void;
}) {
  const { bingoCard } = useBoard();
  const anyLine = bingoCard.anyLine ?? false;
  const line = useLine(anyLine);
  const Square = onToggle ? "button" : "div";

  return (
    <div
      role="group"
      aria-label="Winning pattern"
      className="pattern frame flex aspect-[5/6] min-h-0 flex-col gap-1 p-1.5 font-number leading-none [container-type:size] lg:aspect-auto"
    >
      <div className="flex min-h-0 flex-1 gap-1">
        {LETTERS.map((letter, col) => (
          <div
            key={letter}
            data-letter={letter}
            className="flex flex-1 flex-col gap-1"
          >
            <div className="flex min-h-0 flex-1 items-center justify-center rounded-md bg-letter pt-[0.08em] text-[min(16cqw,16cqh)] text-letter-ink">
              {letter}
            </div>
            {bingoCard[letter].map((marked, index) => {
              const state = anyLine
                ? line.some(([c, r]) => c === col && r === index)
                : marked;
              return (
                <Square
                  key={index}
                  {...(onToggle && {
                    type: "button",
                    "aria-label": `Pattern ${letter} row ${index + 1}`,
                    "aria-pressed": marked && !anyLine,
                    onClick: () => onToggle(letter, index),
                    // A clicked square takes no focus, so Space still calls a ball.
                    onMouseDown: (event: React.MouseEvent) =>
                      event.preventDefault(),
                  })}
                  className={cn(
                    "relative flex min-h-0 flex-1 items-center justify-center rounded-md bg-cell text-[min(9cqw,10cqh)] text-ink ring-1 ring-inset ring-ink/40",
                    onToggle &&
                      "hover:brightness-125 focus-visible:z-10 focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-2 focus-visible:outline-white",
                  )}
                >
                  {state && (
                    <span className="absolute inset-0 rounded-md bg-accent duration-200 animate-in fade-in zoom-in-50">
                      {!onToggle && !anyLine && (
                        <span className="sr-only">
                          {letter} row {index + 1}
                        </span>
                      )}
                    </span>
                  )}
                  {letter === "N" && index === 2 && (
                    <span
                      className={cn("relative", state && "text-accent-ink")}
                    >
                      FREE
                    </span>
                  )}
                </Square>
              );
            })}
          </div>
        ))}
      </div>
      {anyLine && (
        <p className="pb-0.5 pt-1.5 text-center text-[min(9cqw,10cqh)] text-title">
          Any line wins
        </p>
      )}
    </div>
  );
}
