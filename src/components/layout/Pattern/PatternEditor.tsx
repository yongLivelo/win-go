import { useRef } from "react";
import { useAppContext } from "@/AppContext";
import Pattern from "./Pattern";

/** The organizer's pattern. Asks first when balls are already called. */
export default function PatternEditor() {
  const { bingoCard, setBingoCard, calledBalls } = useAppContext();
  // Asked once per ball, not again for every square of the new pattern.
  const allowedAt = useRef(0);

  const toggle = (letter: string, index: number) => {
    if (calledBalls.length !== allowedAt.current) {
      const ok =
        !calledBalls.length ||
        confirm(
          "Change the pattern in the middle of the game? This changes who has won: winning cards can appear or disappear.",
        );
      if (!ok) return;
      allowedAt.current = calledBalls.length;
    }
    const marked = bingoCard[letter].map((state, row) =>
      row === index ? !state : state,
    );
    setBingoCard({ ...bingoCard, [letter]: marked });
  };

  return <Pattern onToggle={toggle} />;
}
