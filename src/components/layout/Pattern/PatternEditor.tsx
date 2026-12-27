import { useAppContext } from "@/AppContext";
import type { Letter } from "@/utils/letters";
import { emptyPattern } from "@/utils/patterns";
import Pattern from "./Pattern";
import useSetPattern from "./useSetPattern";

/** The organizer's pattern, with squares to press. */
export default function PatternEditor() {
  const { bingoCard } = useAppContext();
  const setPattern = useSetPattern();

  const toggle = (letter: Letter, index: number) => {
    // With "any line" no square is chosen, so the own pattern starts here.
    const { anyLine, ...marks } = bingoCard;
    const from = anyLine ? emptyPattern : marks;
    const column = from[letter].map((state, row) =>
      row === index ? !state : state,
    );
    setPattern({ ...from, [letter]: column });
  };

  return <Pattern onToggle={toggle} />;
}
