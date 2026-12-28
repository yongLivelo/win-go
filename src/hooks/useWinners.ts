import { useMemo } from "react";
import { useAppContext, usePlayerCards } from "@/AppContext";
import useReports from "@/hooks/useReports";
import { winningCards } from "@/utils/cards";

/**
 * The cards that completed the pattern. "won" also needs a claim before the
 * next ball, or that ball is still the last one.
 */
export default function useWinners() {
  const { bingoCard, calledBalls, cardMode, celebrated } = useAppContext();
  const { playerCards } = usePlayerCards();
  const reports = useReports();

  return useMemo(() => {
    if (cardMode !== "app") return [];
    const claimed = new Set(celebrated);
    const out = new Set<number | string>();
    for (const { card, status, verdict } of reports) {
      if (status === "disqualified") out.add(card.token ?? card.id);
      if (
        status === "accepted" ||
        (status === "waiting" && verdict === "right")
      ) {
        claimed.add(card.id);
      }
    }
    return winningCards(playerCards, bingoCard, calledBalls).map((win) => {
      const { id, token } = win.card;
      let state: "won" | "sleeper" | "disqualified" = "won";
      if (!claimed.has(id)) {
        if (out.has(token ?? id)) state = "disqualified";
        else if (win.callNumber < calledBalls.length) state = "sleeper";
      }
      return { ...win, state };
    });
  }, [bingoCard, calledBalls, cardMode, celebrated, playerCards, reports]);
}
