import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import useReports from "@/hooks/useReports";
import useWinners from "@/hooks/useWinners";

/** Only counts, only on the organizer's screen, and never spoken. */
export default function WinnerNotice({
  onOpen,
  onOpenReports,
}: {
  onOpen: () => void;
  onOpenReports: () => void;
}) {
  const count = useWinners().filter(({ state }) => state === "won").length;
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
