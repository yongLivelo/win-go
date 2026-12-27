import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FileDown,
  Pencil,
  Printer,
  QrCode,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useAppContext, usePlayerCards } from "@/AppContext";
import { usePublished } from "@/PublisherContext";
import CardLinkDialog from "@/components/layout/PlayerLink/CardLinkDialog";
import JoinedPlayers from "@/components/layout/PlayerLink/JoinedPlayers";
import { Button } from "@/components/ui/button";
import useLocalStorage from "@/hooks/useLocalStorage";
import useRemoveCard from "@/hooks/useRemoveCard";
import { cardDesigns, isCardDesign } from "@/utils/cardDesigns";
import {
  MAX_CARDS,
  MAX_EACH,
  MAX_NAME,
  dealCards,
  formatCardNumber,
  generateCards,
  nextCardId,
  pickCards,
  playersIn,
  type PlayerCard,
} from "@/utils/cards";
import { LETTERS } from "@/utils/letters";
import DesignPicker from "./DesignPicker";

const summary =
  "cursor-pointer rounded py-4 text-lg font-bold focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink";

const CardPreview = memo(function CardPreview({
  card,
  onNameChange,
  onPrint,
  making,
  onQr,
  qrReady,
  opened,
  onRemove,
}: {
  card: PlayerCard;
  onNameChange: (id: number, name: string) => void;
  onPrint: (cards: PlayerCard[], print: true) => void;
  making: boolean;
  onQr: (id: number) => void;
  qrReady: boolean;
  opened: boolean;
  onRemove: (card: PlayerCard) => void;
}) {
  const Icon = card.token || opened ? Smartphone : Pencil;
  let origin = "Created by you";
  if (card.token) origin = "Joined on a phone";
  else if (opened) origin = "Created by you, opened on a phone";

  return (
    <div className="rounded-xl border border-ink/20 bg-board p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="font-number text-3xl leading-none text-title">
          {formatCardNumber(card.id)}
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            className="px-3"
            aria-label={`QR code of card ${card.id}`}
            onClick={() => onQr(card.id)}
            disabled={!qrReady}
          >
            <QrCode /> QR
          </Button>
          <Button
            variant="secondary"
            className="px-3"
            aria-label={`Print card ${card.id}`}
            onClick={() => onPrint([card], true)}
            disabled={making}
          >
            <Printer /> Print
          </Button>
        </div>
      </div>
      <input
        value={card.name}
        onChange={(e) => onNameChange(card.id, e.target.value)}
        aria-label={`Player name for card ${card.id}`}
        placeholder="Player name (optional)"
        className="field mb-3 w-full"
        maxLength={MAX_NAME}
      />
      {/* Off-screen grids are not laid out or painted, so typing stays fast with 500 cards. */}
      <div className="grid grid-cols-5 gap-1 text-center font-number text-2xl leading-none [contain-intrinsic-size:auto_224px] [content-visibility:auto]">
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
            const n = card.grid[col][row];
            const free = col === 2 && row === 2;
            return (
              <div
                key={`${letter}-${row}`}
                className="rounded bg-cell pb-1 pt-1.5 text-ink"
              >
                {free ? <span className="text-accent">FREE</span> : n}
              </div>
            );
          }),
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="flex min-w-0 items-center gap-2 text-ink/80">
          <Icon aria-hidden className="size-5 shrink-0" />
          {origin}
        </p>
        <Button
          variant="destructive"
          className="px-3"
          aria-label={`${card.token ? "Remove player" : "Delete card"} ${card.id}`}
          onClick={() => onRemove(card)}
        >
          <Trash2 aria-hidden /> {card.token ? "Remove player" : "Delete card"}
        </Button>
      </div>
    </div>
  );
});

export default function Cards() {
  const { title, cardsEach, setCardsEach, calledBalls } = useAppContext();
  const { links, opened } = usePublished();
  const removeCard = useRemoveCard();
  const { playerCards, setPlayerCards, playerCardsSaved } = usePlayerCards();
  const printed = playerCards.filter(({ token }) => !token);
  const players = playersIn(playerCards);
  const remaining = Math.max(0, MAX_CARDS - playerCards.length);
  const [count, setCount] = useState(10);
  const [list, setList] = useState("");
  const chosen = pickCards(printed, list);
  const [query, setQuery] = useState("");
  const [making, setMaking] = useState(false);
  const [qrId, setQrId] = useState<number | null>(null);
  const [designId, setDesignId] = useLocalStorage(
    "bingo-card-design",
    "gold",
    isCardDesign,
  );
  // A ref, so typing the title does not re-render all 500 cards.
  const look = useRef({ title, design: cardDesigns[0] });
  useEffect(() => {
    look.current = {
      title,
      design: cardDesigns.find(({ id }) => id === designId)!,
    };
  }, [title, designId]);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return playerCards;
    const n = Number(q);
    if (Number.isInteger(n) && n > 0) {
      return playerCards.filter(
        (c) =>
          c.id === n ||
          String(c.id).includes(q) ||
          c.name.toLowerCase().includes(q),
      );
    }
    return playerCards.filter((c) => c.name.toLowerCase().includes(q));
  }, [playerCards, query]);

  const addCards = () => {
    const n = Math.floor(count);
    if (!Number.isFinite(n) || n < 1 || n > remaining) {
      setError(`Enter a number from 1 to ${remaining}.`);
      return;
    }
    setError("");
    try {
      setPlayerCards([
        ...playerCards,
        ...generateCards(n, nextCardId(playerCards), playerCards),
      ]);
    } catch {
      setError("Could not generate cards. Try again.");
    }
  };

  const deleteAll = () => {
    if (!playerCards.length) return;
    const ok = confirm(
      "Delete all cards? Players on phones must join again, and printed cards will stop matching the numbers in the app. This cannot be undone.",
    );
    if (ok) {
      setPlayerCards([]);
      setQuery("");
      setError("");
    }
  };

  // Stable callbacks, so typing a name re-renders one card and not all 500.
  const updateName = useCallback(
    (id: number, name: string) =>
      setPlayerCards((cards) => {
        // All cards of one player have the same name.
        const token = cards.find((c) => c.id === id)?.token;
        return cards.map((c) =>
          c.id === id || (token && c.token === token) ? { ...c, name } : c,
        );
      }),
    [setPlayerCards],
  );

  const makePdf = useCallback(async (cards: PlayerCard[], print: boolean) => {
    setMaking(true);
    setError("");
    try {
      // Loaded only here, because the PDF library is large.
      const { makeCardsPdf } = await import("@/utils/cardsPdf");
      const { title, design } = look.current;
      const url = URL.createObjectURL(
        await makeCardsPdf(cards, title, design, print),
      );
      if (print) {
        if (window.open(url)) return;
        setError(
          "The browser blocked the print page, so the PDF was downloaded. Open it and print it there.",
        );
      }
      const link = document.createElement("a");
      link.href = url;
      link.download =
        cards.length === 1
          ? `bingo-card-${cards[0].id}.pdf`
          : `bingo-cards-${cards.length}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      console.error("Could not make the PDF", error);
      setError("Could not make the PDF. Refresh this page and try again.");
    } finally {
      setMaking(false);
    }
  }, []);

  return (
    <div className="flex flex-col gap-4 border-t border-ink/20 pt-4">
      {!playerCardsSaved && (
        <p role="alert" className="rounded-lg bg-red-700 p-4 text-white">
          <strong>Cards cannot be saved.</strong> The browser storage is full or
          blocked, so after a refresh the app will not recognize printed cards.
          Do not print or refresh: allow site data for this page (no private
          window) or free up space, then create the cards again.
        </p>
      )}
      <section className="flex flex-col items-start gap-3">
        <h3 className="text-lg font-bold">Players on phones</h3>
        <p className="text-ink/80">
          Press <strong>Invite players</strong> below. Everybody opens the same
          link, types a name and gets their cards. They can join until you press{" "}
          <strong>Start the game</strong>. For somebody who is late, press{" "}
          <strong>Let more players join</strong> on the Game screen.
        </p>
        <fieldset
          disabled={calledBalls.length > 0}
          className="flex flex-wrap items-center gap-x-4 gap-y-2 disabled:opacity-60"
        >
          <legend className="sr-only">Cards for each player</legend>
          <span aria-hidden className="font-bold">
            Cards for each player
          </span>
          <span className="flex gap-2">
            {Array.from({ length: MAX_EACH }, (_, i) => i + 1).map((each) => (
              <label
                key={each}
                className="flex h-11 min-w-12 cursor-pointer items-center justify-center rounded-md border-2 border-transparent bg-cell px-3 font-bold outline-2 outline-offset-2 outline-white has-[:checked]:border-accent has-[:checked]:text-title has-[:focus-visible]:outline"
              >
                <input
                  type="radio"
                  name="cards-each"
                  className="sr-only"
                  checked={cardsEach === each}
                  disabled={printed.length + players.length * each > MAX_CARDS}
                  onChange={() => {
                    setCardsEach(each);
                    setPlayerCards((cards) =>
                      dealCards(cards, playersIn(cards), each),
                    );
                  }}
                />
                {each}
              </label>
            ))}
          </span>
          <span className="text-ink/80">
            {calledBalls.length > 0
              ? "You can change this between games."
              : "Also for players who already joined."}
          </span>
        </fieldset>
        <JoinedPlayers />
      </section>
      <div>
        <details className="border-t border-ink/20">
          <summary className={summary}>
            Printed cards (optional)
            {printed.length > 0 && `: ${printed.length}`}
          </summary>
          <DesignPicker value={designId} onChange={setDesignId} />
          <div className="my-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1">
                <span>How many cards</span>
                <input
                  type="number"
                  min={1}
                  max={remaining}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="field w-32"
                />
              </label>
              <Button onClick={addCards} disabled={!remaining}>
                {printed.length ? "Add more" : "Create cards"}
              </Button>
            </div>
            <p className="mt-2 text-ink/80">
              {printed.length} to print, {playerCards.length - printed.length}{" "}
              on phones. You can add {remaining} more. Cards are kept when you
              reset the game.
            </p>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1">
                <span>Which cards to print</span>
                <input
                  value={list}
                  onChange={(e) => setList(e.target.value)}
                  placeholder="All, or 1-5, 8"
                  className="field w-48"
                />
              </label>
              <Button
                onClick={() => makePdf(chosen, true)}
                disabled={!chosen.length || making}
                variant="secondary"
              >
                <Printer /> Print{" "}
                {chosen.length > 0 &&
                  `${chosen.length} ${chosen.length === 1 ? "card" : "cards"}`}
              </Button>
              <Button
                onClick={() => makePdf(chosen, false)}
                disabled={!chosen.length || making}
                variant="secondary"
              >
                <FileDown /> {making ? "Making the PDF..." : "Download PDF"}
              </Button>
            </div>
            <p role="status" className="mt-2 text-ink/80">
              {printed.length > 0 && !chosen.length
                ? "No card to print has that number. Write numbers like 1-5, 8."
                : "4 cards on each page. In the print window, choose A4 paper and 100%."}
            </p>
          </div>
        </details>
        {error && (
          <p role="alert" className="font-bold text-red-200">
            {error}
          </p>
        )}

        <details className="border-t border-ink/20">
          <summary className={summary}>Cards and player names</summary>
          <p className="mb-4 text-ink/80">
            <strong>Print</strong> prints one card. With <strong>QR</strong>, a
            player opens that card on another phone.
          </p>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2">
              <span>Find card number</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. 12"
                className="field w-40"
              />
            </label>
            <span className="text-ink/80">
              Showing {filtered.length} of {playerCards.length}
            </span>
            <Button
              onClick={deleteAll}
              disabled={playerCards.length === 0}
              variant="destructive"
              className="sm:ml-auto"
            >
              Delete all cards
            </Button>
          </div>
          {playerCards.length === 0 ? (
            <p className="text-ink/80">
              No cards yet. Invite players, or create cards to print.
            </p>
          ) : filtered.length === 0 ? (
            <p className="text-ink/80">No card matches "{query}".</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filtered.map((card) => (
                <CardPreview
                  key={card.id}
                  card={card}
                  onNameChange={updateName}
                  onPrint={makePdf}
                  making={making}
                  onQr={setQrId}
                  qrReady={Boolean(links[card.id])}
                  opened={opened.includes(card.id)}
                  onRemove={removeCard}
                />
              ))}
            </div>
          )}
        </details>
      </div>
      {qrId !== null && (
        <CardLinkDialog
          cards={playerCards}
          firstId={qrId}
          onClose={() => setQrId(null)}
        />
      )}
    </div>
  );
}
