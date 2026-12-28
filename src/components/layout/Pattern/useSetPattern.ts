import { useRef } from "react";
import { useAppContext } from "@/AppContext";
import type { Pattern } from "@/utils/letters";

/** Changes the pattern, and asks first when balls are already called. */
export default function useSetPattern() {
  const { setBingoCard, calledBalls } = useAppContext();
  // Asked once per ball, not again for every square of the new pattern.
  const allowedFor = useRef<number[] | null>(null);

  return (pattern: Pattern) => {
    if (calledBalls.length && calledBalls !== allowedFor.current) {
      const ok = confirm(
        "Change the pattern in the middle of the game? This changes who has won: cards that already fill the new pattern become sleepers.",
      );
      if (!ok) return;
      allowedFor.current = calledBalls;
    }
    setBingoCard(pattern);
  };
}
