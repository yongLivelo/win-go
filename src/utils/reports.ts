/** What became of a player's BINGO! report. */
export type ReportStatus = "waiting" | "accepted" | "rejected";

/** `calls` is how many balls were called when it came in. */
export type Report = { id: number; calls: number; status: ReportStatus };

export type Decision = { id: number; status: "accepted" | "rejected" };

export const isReportStatus = (value: unknown): value is ReportStatus =>
  value === "waiting" || value === "accepted" || value === "rejected";

export const isDecision = (value: unknown): value is Decision => {
  const decision = value as Decision | null;
  return (
    Number.isInteger(decision?.id) &&
    (decision?.status === "accepted" || decision?.status === "rejected")
  );
};
