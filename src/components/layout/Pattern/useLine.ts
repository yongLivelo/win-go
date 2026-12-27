import { useEffect, useState } from "react";
import { LINES } from "@/utils/cards";

const still = matchMedia("(prefers-reduced-motion: reduce)");

/** Shows the 12 lines one after the other. None when motion is reduced. */
export default function useLine(on: boolean) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!on || still.matches) return;
    const id = setInterval(() => setIndex((last) => last + 1), 1500);
    return () => clearInterval(id);
  }, [on]);

  return on && !still.matches ? LINES[index % LINES.length] : [];
}
