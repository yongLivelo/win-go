import { verifyCard, type PlayerCard, type VerifyResult } from "./cards.ts";
import type { Pattern } from "./letters.ts";

export const MAX_REASON = 100;

const STATUSES = [
  "waiting",
  "accepted",
  "rejected",
  "sleeper",
  "disqualified",
] as const;

/**
 * What became of a player's BINGO! report. After "rejected" the player can
 * report again; "sleeper" and "disqualified" last until the next game.
 */
export type ReportStatus = (typeof STATUSES)[number];

/** `calls` is how many balls were called when it came in. */
export type Report = { id: number; calls: number; status: ReportStatus };

export type Decision = {
  id: number;
  status: Exclude<ReportStatus, "waiting">;
  /** Only for "disqualified": what the player gets to read. */
  reason?: string;
};

export const isReportStatus = (value: unknown): value is ReportStatus =>
  STATUSES.includes(value as ReportStatus);

export const isDecision = (value: unknown): value is Decision => {
  const decision = value as Decision | null;
  return (
    Number.isInteger(decision?.id) &&
    isReportStatus(decision?.status) &&
    (decision.status as ReportStatus) !== "waiting" &&
    (decision.reason === undefined ||
      (typeof decision.reason === "string" &&
        decision.reason.length <= MAX_REASON))
  );
};

/**
 * The accepted cards to celebrate now. Winners who were celebrated on an earlier
 * ball are left out, because the game went on for another prize.
 */
export const newWinners = <T extends { card: PlayerCard; calls: number }>(
  accepted: T[],
  celebrated: number[],
  calls: number,
) =>
  accepted.filter(
    (report) => report.calls === calls || !celebrated.includes(report.card.id),
  );

/** "sleeper": it was complete, but one more ball was called before the claim. */
export type Verdict = "right" | "wrong" | "sleeper";

/** Judges a card with only the balls that were called when it was claimed. */
export const judge = (
  card: PlayerCard,
  pattern: Pattern,
  calledBalls: number[],
  calls: number,
): { verdict: Verdict; result: VerifyResult } => {
  const result = verifyCard(card, pattern, calledBalls.slice(0, calls));
  if (result.status !== "won") return { verdict: "wrong", result };
  return {
    verdict: result.callNumber === calls ? "right" : "sleeper",
    result,
  };
};
