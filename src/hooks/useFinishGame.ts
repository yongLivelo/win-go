import { useAppContext, usePlayerCards } from "@/AppContext";
import { addGame } from "@/utils/history";
import { today } from "@/utils/settings";

/** Saves the current game to the history and starts the next one. */
export default function useFinishGame() {
  const app = useAppContext();
  const { playerCards } = usePlayerCards();

  return () => {
    app.setHistory((history) =>
      addGame(history, {
        title: app.title,
        date: app.date || today(),
        pattern: app.bingoCard,
        prize: app.prize.trim(),
        calledBalls: app.calledBalls,
        cards: app.cardMode === "app" ? playerCards : null,
      }),
    );
    app.setCalledBalls([]);
    app.setRound((round) => Math.max(Date.now(), round + 1));
  };
}
