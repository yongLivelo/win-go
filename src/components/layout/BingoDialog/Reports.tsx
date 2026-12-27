import { useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { usePublished } from "@/PublisherContext";
import { Button } from "@/components/ui/button";
import useReports from "@/hooks/useReports";
import { cardLabel, type VerifyResult } from "@/utils/cards";
import { renderBall } from "@/utils/renderBall";
import type { Decision } from "@/utils/reports";

const ballName = (ball: number) => `${renderBall(ball)}${ball}`;

const explain = (result: VerifyResult) => {
  if (result.status === "no-pattern") return "No winning pattern is marked.";
  return result.status === "won"
    ? `Right: completed on call ${result.callNumber}, ${ballName(result.ball)}.`
    : `Not yet: ${result.missing.map(ballName).join(", ")} missing.`;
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

  return (
    <section className="border-t border-ink/20 pt-3">
      <h3 className="font-bold">BINGO! reports from phones</h3>
      <p className="mb-2 text-sm text-ink/80">
        Several cards can win. Accept every right one, then press Celebrate
        once. Only the player of a card sees your answer.
      </p>
      <ul className="space-y-2">
        {reports.map(({ card, calls, status, result }) => {
          const right = result.status === "won";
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
                    <span className="text-title">
                      {status === "accepted" ? " Accepted" : " Rejected"}
                    </span>
                  )}
                </p>
                <p className="text-sm text-ink/80">
                  {explain(result)} Reported on call {calls}.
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
                disabled={status === "rejected"}
                onClick={() => answer({ id: card.id, status: "rejected" })}
              >
                Reject
              </Button>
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
