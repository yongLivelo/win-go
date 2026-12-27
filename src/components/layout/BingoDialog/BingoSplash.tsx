import type { ReactNode } from "react";
import { Effects } from "@/components/ui/effects";
import type { EffectId } from "@/utils/effects";
import { cn } from "@/lib/utils";
import { formatCardNumber } from "@/utils/cards";
import { LETTERS } from "@/utils/letters";
import type { Winner } from "@/utils/snapshot";

/** The full-screen BINGO!, for the organizer and the player page. */
export default function BingoSplash({
  effects,
  winners,
  prize,
  children,
}: {
  effects: EffectId[];
  winners: Winner[];
  prize: string;
  children?: ReactNode;
}) {
  return (
    <>
      <div className="rays absolute inset-0" />
      <Effects shown={effects} />
      <div
        className={cn(
          "relative flex h-full flex-col items-center justify-center overflow-hidden p-4",
          prize ? "gap-[4vh]" : "gap-[6vh]",
        )}
      >
        <h2 aria-label="BINGO!" className="flex gap-[1.5vw]">
          {LETTERS.map((letter, i) => (
            <span
              key={letter}
              data-letter={letter}
              className="ball size-[min(17vw,30vh)] animate-[ball-in_700ms_ease-out_backwards]"
              style={{ animationDelay: `${i * 120}ms` }}
            >
              <span className="ball-face pt-[4%] text-[62cqw]">{letter}</span>
            </span>
          ))}
        </h2>
        {winners.length > 0 && (
          <ul
            aria-label={winners.length === 1 ? "Winner" : "Winners"}
            className={cn(
              "flex max-h-[60vh] flex-wrap justify-center gap-x-[3vw] gap-y-[2vh] overflow-auto text-center",
              prize ? "lg:max-h-[34vh]" : "lg:max-h-[45vh]",
              winners.length === 1 &&
                "text-[clamp(2.25rem,min(7vw,13vh),6.5rem)]",
              winners.length > 1 && "text-[clamp(1.75rem,4.5vw,4rem)]",
              winners.length > 6 && "text-[clamp(1.25rem,2.5vw,2.25rem)]",
            )}
          >
            {winners.map(({ id, name }) => (
              <li
                key={id}
                className="min-w-0 max-w-full rounded-xl bg-page/80 px-[0.5em] py-[0.2em]"
              >
                {name && (
                  <span className="block font-title leading-tight text-title [overflow-wrap:anywhere]">
                    {name}
                  </span>
                )}
                <span className="block font-number text-[0.7em] leading-tight">
                  Card {formatCardNumber(id)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {prize && (
          <p className="max-w-full rounded-xl bg-page/80 px-4 py-1 text-center text-[clamp(1.25rem,3vw,2.75rem)] font-bold leading-tight [overflow-wrap:anywhere]">
            Prize: <span className="text-title">{prize}</span>
          </p>
        )}
        {children}
      </div>
    </>
  );
}
