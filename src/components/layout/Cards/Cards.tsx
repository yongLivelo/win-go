import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FileDown } from "lucide-react";
import { useAppContext, usePlayerCards } from "@/AppContext";
import { Button } from "@/components/ui/button";
import useLocalStorage from "@/hooks/useLocalStorage";
import { cardDesigns, isCardDesign } from "@/utils/cardDesigns";
import {
  MAX_CARDS,
  formatCardNumber,
  generateCards,
  type PlayerCard,
} from "@/utils/cards";
import { LETTERS } from "@/utils/letters";
import DesignPicker from "./DesignPicker";

const CardPreview = memo(function CardPreview({
  card,
  onNameChange,
  onDownload,
  making,
}: {
  card: PlayerCard;
  onNameChange: (id: number, name: string) => void;
  onDownload: (cards: PlayerCard[]) => void;
  making: boolean;
}) {
  return (
    <div className="rounded-xl border border-ink/20 bg-board p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="font-number text-3xl leading-none text-title">
          {formatCardNumber(card.id)}
        </div>
        <Button
          variant="secondary"
          aria-label={`PDF of card ${card.id}`}
          onClick={() => onDownload([card])}
          disabled={making}
        >
          PDF
        </Button>
      </div>
      <input
        value={card.name}
        onChange={(e) => onNameChange(card.id, e.target.value)}
        aria-label={`Player name for card ${card.id}`}
        placeholder="Player name (optional)"
        className="field mb-3 w-full"
        maxLength={40}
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
    </div>
  );
});

export default function Cards() {
  const { title } = useAppContext();
  const { playerCards, setPlayerCards, playerCardsSaved } = usePlayerCards();
  const remaining = Math.max(0, MAX_CARDS - playerCards.length);
  const [count, setCount] = useState(10);
  const [query, setQuery] = useState("");
  const [making, setMaking] = useState(false);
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
      const start = playerCards.length
        ? Math.max(...playerCards.map((c) => c.id)) + 1
        : 1;
      setPlayerCards([...playerCards, ...generateCards(n, start, playerCards)]);
    } catch {
      setError("Could not generate cards. Try again.");
    }
  };

  const deleteAll = () => {
    if (!playerCards.length) return;
    const ok = confirm(
      "Delete all cards? Printed cards will stop matching the numbers in the app. This cannot be undone.",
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
      setPlayerCards((cards) =>
        cards.map((c) => (c.id === id ? { ...c, name } : c)),
      ),
    [setPlayerCards],
  );

  const download = useCallback(async (cards: PlayerCard[]) => {
    setMaking(true);
    setError("");
    try {
      // Loaded only here, because the PDF library is large.
      const { makeCardsPdf } = await import("@/utils/cardsPdf");
      const { title, design } = look.current;
      const url = URL.createObjectURL(await makeCardsPdf(cards, title, design));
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
    }
    setMaking(false);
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
      <DesignPicker value={designId} onChange={setDesignId} />
      <div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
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
            {playerCards.length ? "Add more" : "Create cards"}
          </Button>
          <Button
            onClick={() => download(playerCards)}
            disabled={playerCards.length === 0 || making}
            variant="secondary"
          >
            <FileDown /> {making ? "Making the PDF..." : "Download PDF"}
          </Button>
          <Button
            onClick={deleteAll}
            disabled={playerCards.length === 0}
            variant="destructive"
            className="sm:ml-auto"
          >
            Delete all cards
          </Button>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-200">
            {error}
          </p>
        )}
        <p className="mt-2 text-sm text-ink/80">
          {playerCards.length} of {MAX_CARDS} cards registered, you can add{" "}
          {remaining} more. The PDF is A4 with 4 cards per page. Print it at
          100%. Cards are kept when you reset the game.
        </p>
      </div>

      <details>
        <summary className="mb-4 cursor-pointer rounded font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
          Cards and player names
        </summary>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <span>Find card number</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. 12"
              className="field w-40"
            />
          </label>
          <span className="text-sm text-ink/80">
            Showing {filtered.length} of {playerCards.length}
          </span>
        </div>
        {playerCards.length === 0 ? (
          <p className="text-sm text-ink/80">
            No cards yet. Create cards for your players, then download the PDF.
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-ink/80">No card matches "{query}".</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filtered.map((card) => (
              <CardPreview
                key={card.id}
                card={card}
                onNameChange={updateName}
                onDownload={download}
                making={making}
              />
            ))}
          </div>
        )}
      </details>
    </div>
  );
}
