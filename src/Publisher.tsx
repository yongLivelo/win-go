import type { ReactNode } from "react";
import { PublisherContext } from "@/PublisherContext";
import usePublisher from "@/hooks/usePublisher";

/** Apart from App, so typing a player name does not re-render the game. */
export default function Publisher({ children }: { children: ReactNode }) {
  return (
    <PublisherContext.Provider value={usePublisher()}>
      {children}
    </PublisherContext.Provider>
  );
}
