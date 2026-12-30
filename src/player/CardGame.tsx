import { useEffect, useState, type ReactNode } from "react";
import { Ban, Check, CircleX, Hourglass, Moon, Trophy } from "lucide-react";
import CalledBalls from "@/components/layout/CalledBalls";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatCardNumber, verifyCard } from "@/utils/cards";
import { renderBall } from "@/utils/renderBall";
import type { ReportStatus } from "@/utils/reports";
import type { Snapshot } from "@/utils/snapshot";
import HowToPlay from "./HowToPlay";
import Message from "./Message";
import PlayCard from "./PlayCard";
import useMyCards from "./useMyCards";

const answers: Record<ReportStatus, string> = {
  waiting: "Sent. The organizer is checking your card.",
  accepted: "Your BINGO! is right. You won!",
  rejected: "The organizer says: no BINGO! yet.",
  sleeper: "Sleeper: too late, the next ball was already called.",
  disqualified: "You are disqualified for this game.",
};
/** The same next to one of several cards. */
const short: Record<ReportStatus, string> = {
  waiting: "Sent",
  accepted: "You won!",
  rejected: "No BINGO! yet",
  sleeper: "Sleeper",
  disqualified: "Disqualified",
};
const icons = {
  waiting: Hourglass,
  accepted: Trophy,
  rejected: CircleX,
  sleeper: Moon,
  disqualified: Ban,
};

/** One player's cards to mark and report, with the board on a second page. */
export default function CardGame({
  token,
  name = "",
  game,
  board,
  gone: notInGame,
}: {
  token: string;
  /** What the player typed to join; the cards themselves come a moment later. */
  name?: string;
  game: Snapshot;
  board: ReactNode;
  /** Shown instead when the organizer has no such card anymore. */
  gone: ReactNode;
}) {
  const { cards, gone, disqualified, marks, reports, toggleMark, sendReport } =
    useMyCards(token, game);
  const { calledBalls, pattern } = game;
  const calls = calledBalls.length;
  const [page, setPage] = useState<"card" | "board">("card");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  // Only the answer to a report can get lost, so later news about it counts.
  const news = JSON.stringify([reports, disqualified]);
  useEffect(() => setFailed(false), [news]);

  const several = cards.length > 1;
  const numbers = (some: typeof cards) =>
    some
      .map(({ id }) => formatCardNumber(id).replace(" ", "\u00a0"))
      .join(", ");
  /**
   * Not sent yet or rejected, and the marks fill the pattern. Marks that are
   * wrong or too late count too: only the organizer checks them.
   */
  const full = cards.filter(
    (card) =>
      disqualified === null &&
      (!reports[card.id] || reports[card.id] === "rejected") &&
      verifyCard(card, pattern, marks[card.id] ?? []).status === "won",
  );

  const press = (id: number, number: number) => {
    setFailed(false);
    toggleMark(id, number);
  };

  const callBingo = async () => {
    setFailed(false);
    setSending(true);
    try {
      for (const { id } of full) await sendReport(id);
    } catch {
      setFailed(true);
    }
    setSending(false);
  };

  // The news can also come before the lost answer is given up.
  const unsent = failed && full.length > 0;

  if (gone) return notInGame;
  if (!game.started) {
    const player = cards[0]?.name || name;
    return (
      <Message
        title={
          player ? `You are in, ${player}!` : "Waiting for the game to start"
        }
        text="Keep this page open. The game starts by itself."
        ball={player && <Check aria-hidden className="size-14 stroke-[3]" />}
      >
        {cards.length > 0 && (
          <p
            className={cn(
              "text-balance font-number",
              several ? "text-4xl" : "text-5xl",
            )}
          >
            {several ? "Cards" : "Card"} {numbers(cards)}
          </p>
        )}
        <HowToPlay />
      </Message>
    );
  }

  // A report on its way is the newest news; a win stays until the next game.
  const status =
    disqualified !== null
      ? "disqualified"
      : (["waiting", "accepted", "rejected", "sleeper"] as const).find((one) =>
          cards.some(({ id }) => reports[id] === one),
        );
  const about = cards.filter(({ id }) => reports[id] === status);
  const answer = unsent
    ? "Not sent. Press BINGO! again."
    : status &&
      `${several && disqualified === null ? `${numbers(about)}: ` : ""}${answers[status]}${disqualified ? ` Reason: ${disqualified}` : ""}`;
  const Icon = !unsent && status && icons[status];
  const last = calledBalls[calls - 1];
  // The big ball is out of view while a player looks at a lower card.
  const help = `${several && last ? `Last ball: ${renderBall(last)} ${last}. ` : ""}Tap a number to mark it. BINGO! lights up when your marks fill the pattern.`;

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
        <main
          className={cn(
            "mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col gap-3 p-3 lg:overflow-auto",
            several && "md:max-w-5xl",
          )}
        >
          <div className="shrink-0 [--ball:6rem] lg:h-36">
            <CalledBalls />
          </div>
          {!cards.length && (
            <p role="status" className="py-10 text-center text-lg">
              Loading your card...
            </p>
          )}
          <div className={cn("grid gap-4", several && "md:grid-cols-2")}>
            {cards.map((card) => {
              const report = reports[card.id];
              return (
                <div key={card.id}>
                  {several && (
                    <p className="mb-1 flex items-baseline justify-between gap-3 px-1">
                      <span className="font-number text-2xl leading-none text-title">
                        {formatCardNumber(card.id)}
                      </span>
                      <span className="font-bold">
                        {report && short[report]}
                      </span>
                    </p>
                  )}
                  <PlayCard
                    card={card}
                    label={
                      several
                        ? `Your card ${formatCardNumber(card.id)}`
                        : "Your card"
                    }
                    marks={marks[card.id] ?? []}
                    onPress={(number) => press(card.id, number)}
                  />
                </div>
              );
            })}
          </div>
        </main>
      )}
      <div className="sticky bottom-0 z-20 shrink-0 border-t border-accent/50 bg-page p-2">
        <div className="mx-auto max-w-lg space-y-2">
          {cards.length > 0 && (answer || page === "card") && (
            <p
              role="status"
              className={cn(
                "flex items-center justify-center gap-3 text-balance text-center",
                answer && "font-bold text-title",
                Icon &&
                  "rounded-lg border border-accent/60 bg-panel p-2 text-left",
                Icon === Trophy && "bg-accent text-xl text-accent-ink",
              )}
            >
              {Icon && <Icon aria-hidden className="size-6 shrink-0" />}
              {answer || help}
            </p>
          )}
          <nav className="grid grid-cols-[1fr_1fr_1.5fr] gap-2">
            {tab(
              "card",
              several ? (
                `My ${cards.length} cards`
              ) : (
                <>
                  My card <br />
                  {numbers(cards)}
                </>
              ),
            )}
            {tab("board", "Board and pattern")}
            <Button
              className="h-14 px-2 font-title text-2xl"
              disabled={!full.length || !calls || sending}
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
