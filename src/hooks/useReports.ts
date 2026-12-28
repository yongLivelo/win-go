import { useMemo } from "react";
import { useAppContext, usePlayerCards } from "@/AppContext";
import { usePublished } from "@/PublisherContext";
import { judge } from "@/utils/reports";

/** The BINGO! reports from phones, each checked against the balls called by then. */
export default function useReports() {
  const { reports } = usePublished();
  const { bingoCard, calledBalls } = useAppContext();
  const { playerCards } = usePlayerCards();

  return useMemo(
    () =>
      reports.flatMap(({ id, calls, status }) => {
        const card = playerCards.find((other) => other.id === id);
        if (!card) return [];
        const judged = judge(card, bingoCard, calledBalls, calls);
        return [{ card, calls, status, ...judged }];
      }),
    [reports, playerCards, bingoCard, calledBalls],
  );
}
