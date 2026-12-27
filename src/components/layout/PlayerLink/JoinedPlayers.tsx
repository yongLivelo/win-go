import { X } from "lucide-react";
import { usePlayerCards } from "@/AppContext";
import useRemoveCard from "@/hooks/useRemoveCard";
import { formatCardNumber, playersIn } from "@/utils/cards";

/** Everybody who joined with the invite link, newest first. */
export default function JoinedPlayers() {
  const { playerCards } = usePlayerCards();
  const remove = useRemoveCard();
  const joined = playersIn(playerCards).reverse();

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
        {joined.map(({ token, name, ids }) => (
          <li
            key={token}
            className="flex min-w-0 items-center gap-2 rounded-md bg-cell pl-3"
          >
            <span className="min-w-0 font-bold [overflow-wrap:anywhere]">
              {name}
            </span>
            <span className="text-sm text-ink/80">
              {ids.map(formatCardNumber).join(", ")}
            </span>
            <button
              type="button"
              aria-label={`Remove ${name}`}
              title={`Remove ${name}`}
              onClick={() =>
                remove(playerCards.find((card) => card.token === token)!)
              }
              className="flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-red-950 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
