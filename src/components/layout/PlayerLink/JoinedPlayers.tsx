import { X } from "lucide-react";
import { usePlayerCards } from "@/AppContext";
import { formatCardNumber, type PlayerCard } from "@/utils/cards";

/** Everybody who joined with the invite link, newest first. */
export default function JoinedPlayers() {
  const { playerCards, setPlayerCards } = usePlayerCards();
  const joined = playerCards.filter(({ token }) => token).reverse();

  const remove = ({ id, name }: PlayerCard) => {
    if (confirm(`Remove ${name}? Their phone loses the card.`)) {
      setPlayerCards((cards) => cards.filter((card) => card.id !== id));
    }
  };

  return (
    <div>
      <p role="status" className="text-xl font-bold text-title">
        {joined.length
          ? `${joined.length} ${joined.length === 1 ? "player" : "players"} joined`
          : "Nobody has joined yet."}
      </p>
      <ul
        aria-label="Players who joined"
        className="mt-2 flex max-h-60 flex-wrap gap-2 overflow-auto"
      >
        {joined.map((card) => (
          <li
            key={card.id}
            className="flex min-w-0 items-center gap-2 rounded-md bg-cell pl-3"
          >
            <span className="min-w-0 font-bold [overflow-wrap:anywhere]">
              {card.name}
            </span>
            <span className="whitespace-nowrap text-sm text-ink/80">
              {formatCardNumber(card.id)}
            </span>
            <button
              type="button"
              aria-label={`Remove ${card.name}`}
              onClick={() => remove(card)}
              className="flex size-11 items-center justify-center rounded-md hover:bg-red-950 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
