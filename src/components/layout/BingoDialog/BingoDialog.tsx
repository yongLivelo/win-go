import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { CircleCheck, CircleX, Info } from "lucide-react";
import { useAppContext, usePlayerCards } from "@/AppContext";
import { Button } from "@/components/ui/button";
import useReports from "@/hooks/useReports";
import useWinners from "@/hooks/useWinners";
import {
  cardLabel,
  formatCardNumber,
  verifyCard,
  type PlayerCard,
  type Square,
} from "@/utils/cards";
import { LETTERS } from "@/utils/letters";
import { renderBall } from "@/utils/renderBall";
import { newWinners } from "@/utils/reports";
import Reports from "./Reports";

function CardPreview({
  card,
  calledBalls,
  squares,
}: {
  card: PlayerCard;
  calledBalls: number[];
  /** The squares that count. */
  squares: Square[];
}) {
  return (
    <div className="mx-auto w-72">
      <div className="mb-2 truncate text-center font-bold text-title">
        {cardLabel(card)}
      </div>
      <div className="frame grid grid-cols-5 gap-1 p-1 text-center font-number text-2xl leading-none">
        {LETTERS.map((letter) => (
          <div
            key={letter}
            data-letter={letter}
            className="rounded bg-letter pb-1 pt-1.5 text-letter-ink"
          >
            {letter}
          </div>
        ))}
        {[0, 1, 2, 3, 4].map((row) =>
          LETTERS.map((letter, col) => {
            const free = col === 2 && row === 2;
            const n = card.grid[col][row];
            const marked = squares.some(([c, r]) => c === col && r === row);
            const called = free || calledBalls.includes(n);
            return (
              <div
                key={`${letter}-${row}`}
                className={[
                  "rounded pb-1 pt-1.5",
                  called ? "bg-accent text-accent-ink" : "bg-cell text-ink",
                  marked ? "ring-[3px] ring-inset ring-white" : "",
                ].join(" ")}
                title={marked ? "Needed" : undefined}
              >
                {free ? "FREE" : n}
              </div>
            );
          }),
        )}
      </div>
      <div className="mt-2 text-center text-sm text-ink/80">
        Filled: called. White ring: needed to win.
      </div>
    </div>
  );
}

export default function BingoDialog({
  winnersOpen,
  onClose,
  onCelebrate,
}: {
  winnersOpen: boolean;
  onClose: () => void;
  onCelebrate: (winners: PlayerCard[]) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { calledBalls, bingoCard, cardMode, celebrated } = useAppContext();
  const { playerCards } = usePlayerCards();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showWinners, setShowWinners] = useState(winnersOpen);

  useEffect(() => {
    dialogRef.current?.showModal();
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  /** Everybody accepted so far, and the card that was just verified. */
  const accepted = useReports().filter(({ status }) => status === "accepted");
  const celebrate = (verified: PlayerCard[] = []) => {
    const fresh = newWinners(accepted, celebrated, calledBalls.length);
    // With nobody new, all of them are shown once more.
    const shown = fresh.length || verified.length ? fresh : accepted;
    onCelebrate([...new Set([...shown.map(({ card }) => card), ...verified])]);
  };

  const showCard = (id: number) => {
    flushSync(() => {
      setQuery(String(id));
      setSelectedId(id);
    });
    inputRef.current?.closest("form")?.scrollIntoView();
  };

  const selectedCard: PlayerCard | undefined = useMemo(() => {
    if (selectedId == null) return undefined;
    return playerCards.find((c) => c.id === selectedId);
  }, [playerCards, selectedId]);

  const result = useMemo(() => {
    if (!selectedCard) return null;
    return verifyCard(selectedCard, bingoCard, calledBalls);
  }, [selectedCard, bingoCard, calledBalls]);

  const winners = useWinners();
  const lost = winners.find(
    ({ card, state }) => card.id === selectedId && state !== "won",
  )?.state;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label="Bingo verification"
      className="dialog max-h-[95vh] max-w-3xl overflow-auto"
    >
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-title text-3xl text-title">BINGO check</h2>
            <p className="text-sm text-ink/80">
              Check the card of a player who called BINGO.
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => dialogRef.current?.close()}
          >
            Back to the game
          </Button>
        </div>

        <Reports onShow={showCard} onCelebrate={() => celebrate()} />

        {cardMode === "own" || playerCards.length === 0 ? (
          <div className="border-t border-ink/20 pt-3">
            <p className="font-medium">
              {cardMode === "own"
                ? "Compare the player's card with the called numbers on the board."
                : "No cards are registered in the app."}
            </p>
            <p className="mt-1 text-sm text-ink/80">
              If the card is right, celebrate. Everybody sees BINGO!
            </p>
            <Button size="lg" className="mt-3" onClick={() => celebrate()}>
              Celebrate
            </Button>
          </div>
        ) : (
          <div className="border-t border-ink/20 pt-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSelectedId(Number(query));
              }}
              className="flex flex-wrap items-end gap-2"
            >
              <label className="flex flex-col gap-2 text-sm">
                <span className="font-medium">
                  Card number the player claims
                </span>
                <input
                  ref={inputRef}
                  type="number"
                  min={1}
                  required
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedId(null);
                  }}
                  placeholder="e.g. 12"
                  className="field w-44 text-xl"
                />
              </label>
              <Button type="submit">Verify card</Button>
            </form>

            {selectedId != null && !selectedCard && (
              <p
                role="alert"
                className="mt-3 rounded-md border border-red-400/70 bg-red-950 p-3 text-red-100"
              >
                No card found for {formatCardNumber(selectedId)}.
              </p>
            )}

            {selectedCard && result && (
              <div className="mt-3 grid gap-4 md:grid-cols-[1fr_auto]">
                <div role="alert">
                  {result.status === "won" && lost && (
                    <div className="rounded-md border-2 border-amber-400 bg-amber-950 p-4 text-amber-50">
                      <p className="flex items-center gap-2 font-number text-4xl leading-none text-amber-300">
                        <CircleX className="size-8" aria-hidden />
                        {lost === "sleeper" ? "Sleeper" : "Disqualified"}
                      </p>
                      <p className="mt-2 text-lg">
                        {cardLabel(selectedCard)} completed the pattern on call{" "}
                        {result.callNumber}, {renderBall(result.ball)}
                        {result.ball}
                        {lost === "sleeper" &&
                          ", but nobody claimed it before the next ball"}
                        .
                      </p>
                    </div>
                  )}
                  {result.status === "won" && !lost && (
                    <div className="rounded-md border-2 border-green-400 bg-green-950 p-4 text-green-50">
                      <p className="flex items-center gap-2 font-number text-4xl leading-none text-green-300">
                        <CircleCheck className="size-8" aria-hidden />
                        VALID BINGO
                      </p>
                      <p className="mt-2 text-lg">
                        {cardLabel(selectedCard)} completed the pattern on call{" "}
                        {result.callNumber}, {renderBall(result.ball)}
                        {result.ball}.
                      </p>
                      <Button
                        size="lg"
                        className="mt-3"
                        onClick={() => celebrate([selectedCard])}
                      >
                        Celebrate
                      </Button>
                    </div>
                  )}
                  {result.status === "not-won" && (
                    <div className="rounded-md border-2 border-amber-400 bg-amber-950 p-4 text-amber-50">
                      <p className="flex items-center gap-2 font-number text-4xl leading-none text-amber-300">
                        <CircleX className="size-8" aria-hidden />
                        Not yet
                      </p>
                      <p className="mt-2 text-lg">
                        {cardLabel(selectedCard)} is missing{" "}
                        {result.missing.length} number
                        {result.missing.length === 1 ? "" : "s"}:{" "}
                        {result.missing
                          .map((n) => renderBall(n) + n)
                          .join(", ")}
                        .
                      </p>
                    </div>
                  )}
                  {result.status === "no-pattern" && (
                    <div className="rounded-md border-2 border-ink/40 bg-board p-4">
                      <p className="flex items-center gap-2 font-bold">
                        <Info className="size-5" aria-hidden />
                        No winnable pattern selected.
                      </p>
                      <p className="mt-1 text-sm text-ink/80">
                        Mark the pattern on the game screen (more than just the
                        free center) before verifying.
                      </p>
                    </div>
                  )}
                </div>
                <CardPreview
                  card={selectedCard}
                  calledBalls={calledBalls}
                  squares={"squares" in result ? result.squares : []}
                />
              </div>
            )}
          </div>
        )}

        {cardMode === "app" && playerCards.length > 0 && (
          <div className="border-t border-ink/20 pt-3">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowWinners((v) => !v)}
                aria-expanded={showWinners}
              >
                {showWinners ? "Hide winners" : "Show winners"}
              </Button>
              <span className="text-sm text-ink/80">
                Only on this screen. Players see a winner only when you
                celebrate.
              </span>
            </div>
            {showWinners && (
              <div className="mt-3">
                {winners.length === 0 ? (
                  <p className="text-sm text-ink/80">
                    No registered card has completed the pattern yet.
                  </p>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {winners.map((w) => (
                      <li
                        key={w.card.id}
                        className="rounded-md bg-board px-3 py-2"
                      >
                        <span className="font-bold">{cardLabel(w.card)}</span> —
                        completed on call {w.callNumber}, {renderBall(w.ball)}
                        {w.ball}
                        {w.state === "sleeper" && ". Sleeper, too late"}
                        {w.state === "disqualified" && ". Disqualified"}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
