import { createContext, useContext } from "react";
import type { Decision, Report } from "@/utils/reports";

/** "refused": another window was first. "lost": another window took over. */
export type PublishState = "ok" | "unreachable" | "refused" | "lost";

/** What the organizer's browser gets back from the player server. */
export interface Published {
  state: PublishState;
  takeOver: () => Promise<boolean>;
  /** The secret part of each card's link. Empty until the server has the cards. */
  links: Record<number, string>;
  /** The numbers of the cards that are or were open on a phone. */
  opened: number[];
  /** How many players are close to BINGO!, or null when that is not shown. */
  close: number | null;
  /** BINGO! reports from phones, oldest first. */
  reports: Report[];
  decide: (decision: Decision) => Promise<boolean>;
}

export const PublisherContext = createContext<Published | undefined>(undefined);

export const usePublished = () => {
  const published = useContext(PublisherContext);
  if (!published) throw new Error("usePublished must be used in a Publisher");
  return published;
};
