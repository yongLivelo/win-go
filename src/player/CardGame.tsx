import { useState, type ReactNode } from "react";
import { Check, CircleX, Hourglass, Trophy } from "lucide-react";
import CalledBalls from "@/components/layout/CalledBalls";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatCardNumber, verifyCard } from "@/utils/cards";
import { LETTERS } from "@/utils/letters";
import { renderBall } from "@/utils/renderBall";
import type { ReportStatus } from "@/utils/reports";
import type { Snapshot } from "@/utils/snapshot";
import Message from "./Message";
import usePlayerCard from "./usePlayerCard";

const answers: Record<ReportStatus, string> = {
  waiting: "Sent. The organizer is checking your card.",
  accepted: "Your BINGO! is right. You won!",
  rejected: "The organizer says: no BINGO! yet.",
};
const icons = { waiting: Hourglass, accepted: Trophy, rejected: CircleX };

const UNSURE =
  "Your marks do not fill the pattern. Press BINGO! again if you are sure.";

/** One player's card to mark and report, with the board on a second page. */
export default function CardGame({
  token,
  name = "",
  game,
  board,
  gone: notInGame,
}: {
  token: string;
  /** What the player typed to join; the card itself comes a moment later. */
  name?: string;
  game: Snapshot;
  board: ReactNode;
  /** Shown instead when the organizer has no such card anymore. */
  gone: ReactNode;
}) {
  const { card, gone, marks, report, toggleMark, sendReport } = usePlayerCard(
    token,
    game,
  );
  const { calledBalls, pattern } = game;
  const calls = calledBalls.length;
  const [page, setPage] = useState<"card" | "board">("card");
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState({ text: "", until: 0 });
  // Most notes go away with the next call, which can make them untrue.
  const say = (text: string, until = calls) => setNote({ text, until });
  const said = calls <= note.until ? note.text : "";

  const press = (number: number) => {
    const called = calledBalls.includes(number);
    say(
      called ? "" : `${renderBall(number)} ${number} has not been called yet.`,
    );
    if (called) toggleMark(number);
  };

  const callBingo = async () => {
    const marked = verifyCard(card!, pattern, marks);
    if (marked.status !== "won" && said !== UNSURE) return say(UNSURE);
    say("");
    setSending(true);
    await sendReport().catch(() => say("Not sent. Press BINGO! again.", 75));
    setSending(false);
  };

  if (gone) return notInGame;
  if (!game.started) {
    const player = card?.name || name;
    return (
      <Message
        title={
          player ? `You are in, ${player}!` : "Waiting for the game to start"
        }
        text="Keep this page open. The game starts by itself."
        ball={player && <Check aria-hidden className="size-14 stroke-[3]" />}
      >
        {card && (
          <p className="font-number text-5xl">
            Card {formatCardNumber(card.id)}
          </p>
        )}
      </Message>
    );
  }

  const answer = said || (report && answers[report]);
  const Icon = !said && report && icons[report];
  const won = Icon === Trophy;
  const tab = (id: typeof page, label: ReactNode) => (
    <Button
      variant={page === id ? "secondary" : "ghost"}
      aria-current={page === id ? "page" : undefined}
      className={cn(
        "h-14 whitespace-normal border-2 px-2 leading-tight",
        page === id ? "border-accent" : "border-ink/25",
      )}
      onClick={() => setPage(id)}
    >
      <span>{label}</span>
    </Button>
  );

  return (
    <>
      {page === "board" ? (
        board
      ) : (
        <main className="mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col gap-3 p-3 lg:overflow-auto">
          <div className="shrink-0 [--ball:6rem] lg:h-36">
            <CalledBalls />
          </div>
          {!card ? (
            <p role="status" className="py-10 text-center text-lg">
              Loading your card...
            </p>
          ) : (
            <div
              role="group"
              aria-label="Your card"
              className="frame grid touch-manipulation grid-cols-5 gap-1 p-1.5 text-center font-number text-4xl leading-none"
            >
              {LETTERS.map((letter) => (
                <div
                  key={letter}
                  data-letter={letter}
                  className="rounded-md bg-letter pb-1 pt-2 text-letter-ink"
                >
                  {letter}
                </div>
              ))}
              {[0, 1, 2, 3, 4].map((row) =>
                LETTERS.map((letter, col) => {
                  const number = card.grid[col][row];
                  if (!number) {
                    return (
                      <div
                        key={letter}
                        className="daub flex items-center justify-center rounded-md bg-cell pt-1 text-2xl"
                      >
                        FREE
                      </div>
                    );
                  }
                  const marked = marks.includes(number);
                  return (
                    <button
                      key={letter}
                      type="button"
                      aria-label={`${letter} ${number}`}
                      aria-pressed={marked}
                      onClick={() => press(number)}
                      className={cn(
                        "h-[7svh] max-h-14 min-h-11 select-none rounded-md pt-1 ring-1 ring-inset ring-ink/40 focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-2 focus-visible:outline-white",
                        "bg-cell",
                        marked && "daub",
                      )}
                    >
                      {number}
                    </button>
                  );
                }),
              )}
            </div>
          )}
        </main>
      )}
      <div className="sticky bottom-0 z-20 shrink-0 border-t border-accent/50 bg-page p-2">
        <div className="mx-auto max-w-lg space-y-2">
          {card && (answer || page === "card") && (
            <p
              role="status"
              className={cn(
                "flex items-center justify-center gap-3 text-balance text-center",
                answer && "font-bold text-title",
                Icon &&
                  "rounded-lg border border-accent/60 bg-panel p-2 text-left",
                won && "bg-accent text-xl text-accent-ink",
              )}
            >
              {Icon && <Icon aria-hidden className="size-6 shrink-0" />}
              {answer || "Tap a called number to mark it."}
            </p>
          )}
          <nav className="grid grid-cols-[1fr_1fr_1.5fr] gap-2">
            {tab(
              "card",
              <>
                My card <br />
                {card && formatCardNumber(card.id)}
              </>,
            )}
            {tab("board", "Board and pattern")}
            <Button
              className="h-14 px-2 font-title text-2xl"
              disabled={
                !card ||
                !calls ||
                sending ||
                report === "waiting" ||
                report === "accepted"
              }
              onClick={callBingo}
            >
              BINGO!
            </Button>
          </nav>
        </div>
      </div>
    </>
  );
}
