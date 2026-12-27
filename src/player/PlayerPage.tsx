import { useEffect, useLayoutEffect, useMemo } from "react";
import { Volume2, VolumeX, WifiOff } from "lucide-react";
import { BoardContext } from "@/BoardContext";
import Backdrop from "@/components/layout/Backdrop";
import BingoSplash from "@/components/layout/BingoDialog/BingoSplash";
import CalledBalls from "@/components/layout/CalledBalls";
import Monitor from "@/components/layout/Monitor";
import Pattern from "@/components/layout/Pattern/Pattern";
import { Button } from "@/components/ui/button";
import { lettersIn } from "@/utils/letters";
import type { Snapshot } from "@/utils/snapshot";
import usePublicGame from "./usePublicGame";
import useSound from "./useSound";

// The TV window runs on the organizer's PC, which already plays the sound.
const onOrganizerPc = location.hostname === "localhost";

function Board({ game }: { game: Snapshot }) {
  const board = useMemo(
    () => ({
      calledBalls: game.calledBalls,
      bingoCard: game.pattern,
      enabledLetters: lettersIn(game.pattern),
    }),
    [game],
  );

  return (
    <BoardContext.Provider value={board}>
      <main className="grid min-h-0 flex-1 gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_28vw] lg:grid-rows-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="player-board min-h-0 lg:row-span-2">
          <Monitor />
        </div>
        <Pattern />
        <div className="order-first min-h-0 lg:order-none">
          <CalledBalls />
        </div>
      </main>
    </BoardContext.Provider>
  );
}

/** What everybody with the link sees. It only shows, it cannot change. */
export default function PlayerPage() {
  const { game, connection } = usePublicGame();
  const sound = useSound(game);
  const title = game?.title || "Bingo";

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = game?.theme ?? "gold";
  }, [game?.theme]);
  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <div className="isolate flex min-h-dvh flex-col lg:h-dvh">
      <Backdrop />
      <header className="flex shrink-0 items-center justify-center gap-3 border-b border-accent/50 bg-page px-3 py-2 lg:h-[--header] lg:py-0">
        <h1 className="line-clamp-2 text-balance text-center font-title text-2xl leading-tight text-title [overflow-wrap:anywhere] lg:line-clamp-1 lg:text-[clamp(1.6rem,4.4vh,3rem)]">
          {title}
        </h1>
        {!onOrganizerPc && connection !== "wrong-link" && (
          <Button
            variant={sound.on ? "secondary" : "default"}
            className="shrink-0"
            onClick={sound.toggle}
          >
            {sound.on ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
            {sound.on ? "Sound is on" : "Turn on sound"}
          </Button>
        )}
      </header>

      {connection === "wrong-link" ? (
        <Message
          title="This link no longer works"
          text="Ask the organizer for the new link."
        />
      ) : game?.started ? (
        <Board game={game} />
      ) : (
        <Message
          title="Waiting for the game to start"
          text="Keep this page open. The board appears by itself."
        />
      )}

      {game?.celebrating && connection !== "wrong-link" && (
        <div role="alert" className="fixed inset-0 z-30 bg-page">
          <BingoSplash effects={game.effects} />
        </div>
      )}
      <div role="status">
        {connection === "lost" && (
          <p className="fixed left-1/2 top-2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-ink/40 bg-panel px-4 py-2 text-sm font-bold shadow-lg">
            <WifiOff className="size-4" aria-hidden /> Reconnecting
          </p>
        )}
      </div>
    </div>
  );
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="ball mb-4 size-32 lg:size-56">
        <div className="ball-face pt-[4%] text-[42cqw]">?</div>
      </div>
      <h2 className="text-balance font-title text-3xl text-title lg:text-6xl">
        {title}
      </h2>
      <p className="text-lg text-ink/80 lg:text-3xl">{text}</p>
    </main>
  );
}
