import { useMemo } from "react";
import { useAppContext, usePlayerCards } from "@/AppContext";
import { Button } from "@/components/ui/button";
import { winningCards } from "@/utils/cards";

/** Only a count, only on the organizer's screen, and never spoken. */
export default function WinnerNotice({ onOpen }: { onOpen: () => void }) {
  const { calledBalls, bingoCard, cardMode } = useAppContext();
  const { playerCards } = usePlayerCards();
  const count = useMemo(
    () =>
      cardMode === "app"
        ? winningCards(playerCards, bingoCard, calledBalls).length
        : 0,
    [cardMode, playerCards, bingoCard, calledBalls],
  );
  if (!count) return null;

  return (
    <Button
      variant="secondary"
      className="border border-accent"
      onClick={onOpen}
    >
      {count} {count === 1 ? "card" : "cards"} won
    </Button>
  );
}
