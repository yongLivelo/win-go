import { useBoard } from "@/BoardContext";
import { cn } from "@/lib/utils";
import { LETTERS } from "@/utils/letters";

export default function Monitor() {
  const { calledBalls, enabledLetters } = useBoard();
  const lastCalledBall = calledBalls[calledBalls.length - 1];

  return (
    <div className="frame flex h-full gap-1 p-1.5 font-number leading-none lg:flex-col lg:[container-type:size]">
      {LETTERS.map((letter, row) => {
        const inPlay = enabledLetters.includes(letter);
        return (
          <div
            key={letter}
            data-letter={letter}
            className="flex min-h-0 min-w-0 flex-1 flex-col gap-1 text-[min(8.5vw,3rem)] lg:flex-row lg:text-[min(6.6cqw,15cqh)]"
          >
            <div
              className={cn(
                "flex min-h-14 min-w-0 flex-1 items-center justify-center rounded-md pt-[0.08em] text-[1.2em] lg:min-h-0",
                inPlay ? "bg-letter text-letter-ink" : "bg-panel text-letter",
              )}
            >
              {letter}
            </div>
            {Array.from({ length: 15 }, (_, i) => row * 15 + i + 1).map(
              (number) => {
                const called = calledBalls.includes(number);
                const last = number === lastCalledBall;
                return (
                  <div
                    key={number}
                    className={cn(
                      "relative flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-md bg-ink/[0.07] pt-[0.08em] lg:min-h-0",
                      inPlay ? "text-ink/[0.55]" : "text-ink/40",
                      called && "text-letter-ink",
                      last && "z-10",
                    )}
                  >
                    {called && (
                      <span
                        className={cn(
                          "absolute inset-0 rounded-md bg-letter duration-300 animate-in fade-in zoom-in-50",
                          last &&
                            "-inset-0.5 bg-white shadow-[0_0_1.5rem_rgb(var(--letter))] ring-[3px] ring-letter",
                        )}
                      />
                    )}
                    <span className={cn("relative", last && "scale-110")}>
                      {number}
                    </span>
                  </div>
                );
              },
            )}
          </div>
        );
      })}
    </div>
  );
}
