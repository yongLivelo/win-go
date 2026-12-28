import { useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { usePublished } from "@/PublisherContext";
import { Button } from "@/components/ui/button";
import useReports from "@/hooks/useReports";
import { cardLabel, type PlayerCard, type VerifyResult } from "@/utils/cards";
import { renderBall } from "@/utils/renderBall";
import {
  MAX_REASON,
  type Decision,
  type ReportStatus,
  type Verdict,
} from "@/utils/reports";

const ballName = (ball: number) => `${renderBall(ball)}${ball}`;

const explain = (verdict: Verdict, result: VerifyResult) => {
  if (result.status === "no-pattern") return "No winning pattern is marked.";
  if (result.status === "not-won") {
    return `Wrong: ${result.missing.map(ballName).join(", ")} not called.`;
  }
  return `${verdict === "right" ? "Right" : "Sleeper, too late"}: completed on call ${result.callNumber}, ${ballName(result.ball)}.`;
};

const labels: Record<ReportStatus, string> = {
  waiting: "",
  accepted: "Accepted",
  rejected: "Rejected",
  sleeper: "Rejected",
  disqualified: "Disqualified",
};

/** What players reported from their phones. The organizer decides on each. */
export default function Reports({
  onShow,
  onCelebrate,
}: {
  onShow: (id: number) => void;
  onCelebrate: () => void;
}) {
  const { decide } = usePublished();
  const reports = useReports();
  const [failed, setFailed] = useState(false);
  if (!reports.length) return null;

  const answer = async (decision: Decision) =>
    setFailed(!(await decide(decision)));

  const disqualify = (card: PlayerCard) => {
    const reason = prompt(
      `Disqualify ${card.name.trim() || cardLabel(card)} for the rest of this game, with all their cards? You can write a reason, only for them:`,
    );
    if (reason === null) return;
    void answer({
      id: card.id,
      status: "disqualified",
      reason: reason.slice(0, MAX_REASON),
    });
  };

  return (
    <section className="border-t border-ink/20 pt-3">
      <h3 className="font-bold">BINGO! reports from phones</h3>
      <p className="mb-2 text-sm text-ink/80">
        Several cards can win. Accept every right one, then press Celebrate
        once. Only the player of a card sees your answer. Reject also takes back
        a disqualification.
      </p>
      <ul className="space-y-2">
        {reports.map(({ card, calls, status, verdict, result }) => {
          const right = verdict === "right";
          const Icon = right ? CircleCheck : CircleX;
          return (
            <li
              key={card.id}
              className="flex flex-wrap items-center gap-2 rounded-md bg-board px-3 py-2"
            >
              <Icon
                aria-hidden
                className={right ? "text-green-300" : "text-amber-300"}
              />
              <div className="min-w-0 flex-1 basis-60">
                <p className="font-bold [overflow-wrap:anywhere]">
                  {cardLabel(card)}
                  {status !== "waiting" && (
                    <span className="text-title"> {labels[status]}</span>
                  )}
                </p>
                <p className="text-sm text-ink/80">
                  {explain(verdict, result)} Reported on call {calls}.
                </p>
              </div>
              <Button variant="ghost" onClick={() => onShow(card.id)}>
                Show card
              </Button>
              <Button
                disabled={!right || status === "accepted"}
                onClick={() => answer({ id: card.id, status: "accepted" })}
              >
                Accept
              </Button>
              <Button
                variant="secondary"
                disabled={status === "rejected" || status === "sleeper"}
                onClick={() =>
                  answer({
                    id: card.id,
                    status: verdict === "sleeper" ? "sleeper" : "rejected",
                  })
                }
              >
                Reject
              </Button>
              {!right && (
                <Button
                  variant="destructive"
                  disabled={status === "disqualified"}
                  onClick={() => disqualify(card)}
                >
                  Disqualify
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-red-200">
          That did not work. Check that npm run party is running, then press
          again.
        </p>
      )}
      {reports.some(({ status }) => status === "accepted") && (
        <Button size="lg" className="mt-3" onClick={onCelebrate}>
          Celebrate
        </Button>
      )}
    </section>
  );
}
