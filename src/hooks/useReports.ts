import { useMemo } from "react";
import { useAppContext, usePlayerCards } from "@/AppContext";
import { usePublished } from "@/PublisherContext";
import { verifyCard } from "@/utils/cards";

/** The BINGO! reports from phones, each checked against the called balls. */
export default function useReports() {
  const { reports } = usePublished();
  const { bingoCard, calledBalls } = useAppContext();
  const { playerCards } = usePlayerCards();

  return useMemo(
    () =>
      reports.flatMap(({ id, calls, status }) => {
        const card = playerCards.find((other) => other.id === id);
        if (!card) return [];
        const result = verifyCard(card, bingoCard, calledBalls);
        return [{ card, calls, status, result }];
      }),
    [reports, playerCards, bingoCard, calledBalls],
  );
}
