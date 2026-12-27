import { useMemo } from "react";
import { BellRing } from "lucide-react";
import { useAppContext, usePlayerCards } from "@/AppContext";
import { Button } from "@/components/ui/button";
import useReports from "@/hooks/useReports";
import { winningCards } from "@/utils/cards";

/** Only counts, only on the organizer's screen, and never spoken. */
export default function WinnerNotice({
  onOpen,
  onOpenReports,
}: {
  onOpen: () => void;
  onOpenReports: () => void;
}) {
  const { calledBalls, bingoCard, cardMode } = useAppContext();
  const { playerCards } = usePlayerCards();
  const count = useMemo(
    () =>
      cardMode === "app"
        ? winningCards(playerCards, bingoCard, calledBalls).length
        : 0,
    [cardMode, playerCards, bingoCard, calledBalls],
  );
  const open = useReports().filter(({ status }) => status === "waiting").length;

  return (
    <div className="flex flex-wrap gap-3">
      {open > 0 && (
        <Button onClick={onOpenReports}>
          <BellRing aria-hidden /> {open} BINGO!{" "}
          {open === 1 ? "report" : "reports"}
        </Button>
      )}
      {count > 0 && (
        <Button
          variant="secondary"
          className="border border-accent"
          onClick={onOpen}
        >
          {count} {count === 1 ? "card" : "cards"} won
        </Button>
      )}
    </div>
  );
}
