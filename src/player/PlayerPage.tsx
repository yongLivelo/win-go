import { useEffect, useLayoutEffect, useMemo } from "react";
import { Volume2, VolumeX, WifiOff } from "lucide-react";
import { BoardContext } from "@/BoardContext";
import GameNews from "@/components/layout/GameNews";
import Backdrop from "@/components/layout/Backdrop";
import BingoSplash from "@/components/layout/BingoDialog/BingoSplash";
import CalledBalls from "@/components/layout/CalledBalls";
import Monitor from "@/components/layout/Monitor";
import Pattern from "@/components/layout/Pattern/Pattern";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatCardNumber } from "@/utils/cards";
import { lettersIn } from "@/utils/letters";
import type { Snapshot } from "@/utils/snapshot";
import CardGame from "./CardGame";
import Invited from "./Invited";
import Lobby from "./Lobby";
import Message from "./Message";
import usePublicGame from "./usePublicGame";
import useSound from "./useSound";

// The TV window runs on the organizer's PC, which already plays the sound.
const onOrganizerPc = location.hostname === "localhost";

const TV = "tv=";
const hash = location.hash.slice(1);
/** "join" for the invite link, the secret of one card, or "" to only watch. */
const link = hash.startsWith(TV) ? "" : hash;
/** For the QR code on the TV. Not on other devices, where a link could lie. */
const invite =
  onOrganizerPc && hash.startsWith(TV)
    ? decodeURIComponent(hash.slice(TV.length))
    : "";

function Board() {
  return (
    <main className="grid min-h-0 flex-1 gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_28vw] lg:grid-rows-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="player-board min-h-0 lg:row-span-2">
        <Monitor />
      </div>
      <Pattern />
      <div className="order-first min-h-0 lg:order-none">
        <CalledBalls />
      </div>
    </main>
  );
}

function Game({ game }: { game: Snapshot }) {
  const board = useMemo(
    () => ({
      calledBalls: game.calledBalls,
      shaking: game.shaking,
      bingoCard: game.pattern,
      enabledLetters: lettersIn(game.pattern),
    }),
    [game],
  );

  return (
    <BoardContext.Provider value={board}>
      {link === "join" ? (
        <Invited game={game} board={<Board />} />
      ) : link ? (
        <CardGame
          key={game.round}
          token={link}
          game={game}
          board={<Board />}
          gone={
            <Message
              title="This card is not in the game"
              text="Ask the organizer for a new QR code."
            />
          }
        />
      ) : (
        <Board />
      )}
    </BoardContext.Provider>
  );
}

/** What everybody with a link sees: the board, or also their own card. */
export default function PlayerPage() {
  const { game, connection } = usePublicGame();
  const sound = useSound(game, !link);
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
        <h1 className="line-clamp-2 text-balance text-center font-title text-xl leading-tight text-title [overflow-wrap:anywhere] lg:line-clamp-1 lg:text-[clamp(1.6rem,4.4vh,3rem)]">
          {title}
        </h1>
        {!onOrganizerPc && connection !== "wrong-link" && (
          <Button
            variant="secondary"
            className={cn(
              "shrink-0 border px-3",
              sound.on ? "border-transparent" : "border-accent",
            )}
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
      ) : game && (link || game.started) ? (
        <>
          {game.started && <GameNews prize={game.prize} close={game.close} />}
          {game.started && game.joinable && !game.calledBalls.length && (
            <p
              role="status"
              className="shrink-0 text-balance bg-accent px-3 py-2 text-center font-bold text-accent-ink lg:py-1 lg:text-[clamp(1.25rem,4vh,3rem)] lg:leading-snug"
            >
              Get ready!{" "}
              {game.joinOpen ? "You can still join." : "Joining is closed."}
            </p>
          )}
          {!link && game.claims.length > 0 && (
            <p
              role="status"
              className="shrink-0 text-balance bg-accent px-3 py-2 text-center font-bold text-accent-ink [overflow-wrap:anywhere] lg:py-1 lg:text-[clamp(1.25rem,4vh,3rem)] lg:leading-snug"
            >
              BINGO! called by{" "}
              {game.claims
                .map(({ id, name }) => `${name} ${formatCardNumber(id)}`.trim())
                .join(", ")}
              . Checking...
            </p>
          )}
          <Game game={game} />
        </>
      ) : (
        <Lobby lobby={game?.lobby ?? null} invite={invite} />
      )}

      {game?.celebrating && connection !== "wrong-link" && (
        <div role="alert" className="fixed inset-0 z-30 bg-page">
          <BingoSplash
            effects={game.effects}
            winners={game.celebrating}
            prize={game.prize}
          />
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
