import { useAppContext, usePlayerCards } from "@/AppContext";
import { addGame } from "@/utils/history";
import { today } from "@/utils/settings";

export default function useFinishGame() {
  const app = useAppContext();
  const { playerCards } = usePlayerCards();

  /** Saves the game to the history, unless it is cancelled, and clears it. */
  const finishGame = (save = true) => {
    if (save) {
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
    }
    app.setCalledBalls([]);
    // Whoever came too late for this game can join the next one.
    app.setJoinOpen(true);
    app.setRound((round) => Math.max(Date.now(), round + 1));
  };

  /** Also goes back to before the start, so players wait again. */
  const closeGame = (save = true) => {
    finishGame(save);
    app.setCelebrating(null);
    app.setLive(false);
    app.setDate("");
  };

  return { finishGame, closeGame };
}
