import { Trash2 } from "lucide-react";
import { useAppContext } from "@/AppContext";
import { Button } from "@/components/ui/button";
import { patternText, type FinishedGame } from "@/utils/history";
import { formatCardNumber } from "@/utils/cards";
import { renderBall } from "@/utils/renderBall";

const dateText = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString(undefined, {
    dateStyle: "medium",
  });

const winnersText = ({ winners }: FinishedGame) => {
  if (!winners) return "Players used their own cards";
  if (!winners.length) return "No winning cards";
  return winners
    .map(
      ({ id, name, callNumber, ball }) =>
        `${formatCardNumber(id)}${name && ` ${name}`} (call ${callNumber}, ${renderBall(ball)}${ball})`,
    )
    .join(", ");
};

export default function History() {
  const { history, setHistory } = useAppContext();

  if (!history.length) {
    return (
      <p className="text-sm text-ink/80">
        No finished games yet. A game is saved here when you reset it or set up
        a new one.
      </p>
    );
  }

  const byDate = [...history].sort(
    (a, b) => b.date.localeCompare(a.date) || b.id - a.id,
  );
  return (
    <ul className="divide-y divide-ink/20">
      {byDate.map((game) => (
        <li key={game.id} className="flex items-start gap-3 py-3">
          <div className="min-w-0 flex-1 break-words">
            <p className="font-bold">
              {dateText(game.date)}: {game.title || "Bingo"}
            </p>
            <p className="text-sm text-ink/80">
              {game.calls} {game.calls === 1 ? "call" : "calls"}. Pattern:{" "}
              {patternText(game.pattern)}
              {game.prize && `. Prize: ${game.prize}`}
            </p>
            <p className="text-sm">{winnersText(game)}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete ${game.title || "Bingo"}, ${dateText(game.date)}`}
            onClick={() => {
              if (confirm("Delete this game from the history?")) {
                setHistory((games) => games.filter((g) => g?.id !== game.id));
              }
            }}
          >
            <Trash2 />
          </Button>
        </li>
      ))}
    </ul>
  );
}
