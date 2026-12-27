import type { ReactNode } from "react";
import { Effects } from "@/components/ui/effects";
import type { EffectId } from "@/utils/effects";
import { LETTERS } from "@/utils/letters";

/** The full-screen BINGO!, for the organizer and the player page. */
export default function BingoSplash({
  effects,
  children,
}: {
  effects: EffectId[];
  children?: ReactNode;
}) {
  return (
    <>
      <div className="rays absolute inset-0" />
      <Effects shown={effects} />
      <div className="relative flex h-full flex-col items-center justify-center gap-[8vh] overflow-hidden">
        <h2 aria-label="BINGO!" className="flex gap-[1.5vw]">
          {LETTERS.map((letter, i) => (
            <span
              key={letter}
              data-letter={letter}
              className="ball size-[17vw] animate-[ball-in_700ms_ease-out_backwards]"
              style={{ animationDelay: `${i * 120}ms` }}
            >
              <span className="ball-face pt-[4%] text-[62cqw]">{letter}</span>
            </span>
          ))}
        </h2>
        {children}
      </div>
    </>
  );
}
