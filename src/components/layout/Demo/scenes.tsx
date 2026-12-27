import type { ReactNode } from "react";
import { BellRing, Check, CircleCheck, QrCode } from "lucide-react";
import { BoardContext } from "@/BoardContext";
import { CardPreview } from "@/components/layout/BingoDialog/BingoDialog";
import BingoSplash from "@/components/layout/BingoDialog/BingoSplash";
import Board from "@/components/layout/Board";
import CalledBalls from "@/components/layout/CalledBalls";
import GameNews from "@/components/layout/GameNews";
import Pattern from "@/components/layout/Pattern/Pattern";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import PlayCard from "@/player/PlayCard";
import { cardLabel, countClose, verifyCard } from "@/utils/cards";
import { demoBalls, demoCard, demoPrize } from "@/utils/demoGame";
import { lettersIn, type Pattern as Marks } from "@/utils/letters";
import { presets } from "@/utils/patterns";

const anyLine = presets[0].pattern;
const names = ["Ana", "Ben", "Lola"];
/** Larger on a big screen, and small enough for a phone. */
const SIZE = "max-lg:[zoom:0.8] lg:[@media(min-height:1000px)]:[zoom:1.4]";

export type SceneProps = { second: number };

/** Gives the real board parts the pretend game. */
function Game({
  calls = 0,
  pattern = anyLine,
  children,
}: {
  calls?: number;
  pattern?: Marks;
  children: ReactNode;
}) {
  return (
    <BoardContext.Provider
      value={{
        calledBalls: demoBalls.slice(0, calls),
        bingoCard: pattern,
        enabledLetters: lettersIn(pattern),
      }}
    >
      {children}
    </BoardContext.Provider>
  );
}

function Center({ children }: { children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex h-full flex-col items-center justify-center gap-6 p-4 lg:flex-row lg:gap-16",
        SIZE,
      )}
    >
      {children}
    </div>
  );
}

function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[26rem] w-80 shrink-0 flex-col justify-center gap-3 overflow-hidden rounded-[2rem] border-[10px] border-black bg-page p-3 text-center ring-2 ring-ink/50">
      {children}
    </div>
  );
}

export function PatternScene({ second }: SceneProps) {
  // Ends with "Any line", which the pretend game uses.
  const chosen = presets[(Math.floor(second / 2) + 1) % presets.length];
  return (
    <Game pattern={chosen.pattern}>
      <div
        className={cn(
          "flex h-full flex-col items-center justify-center gap-5 p-4",
          SIZE,
        )}
      >
        <div className="flex flex-wrap justify-center gap-2">
          {presets.map(({ name }) => (
            <Button
              key={name}
              variant="secondary"
              className={cn(
                "border-2 px-3",
                name === chosen.name
                  ? "border-accent text-title"
                  : "border-transparent",
              )}
            >
              {name}
            </Button>
          ))}
        </div>
        <div className="grid min-h-0 w-full max-w-80 lg:max-h-[28rem] lg:max-w-[26rem] lg:flex-1">
          <Pattern />
        </div>
      </div>
    </Game>
  );
}

export function InviteScene({ second }: SceneProps) {
  const joined = names.slice(0, Math.max(0, second - 4));
  return (
    <Center>
      <div className="hidden w-80 flex-col items-center gap-4 lg:flex">
        <div className="rounded-xl bg-white p-4 text-black">
          <QrCode aria-hidden className="size-52 stroke-[1.5]" />
        </div>
        <p className="font-title text-2xl text-title">
          {joined.length
            ? `${joined.length} ${joined.length === 1 ? "player" : "players"} joined`
            : "Nobody has joined yet"}
        </p>
        <div className="flex h-11 gap-2">
          {joined.map((name) => (
            <span
              key={name}
              className="flex items-center rounded-md bg-cell px-4 font-bold duration-300 animate-in fade-in zoom-in-50"
            >
              {name}
            </span>
          ))}
        </div>
      </div>
      <Phone>
        {joined.length ? (
          <>
            <div className="ball mx-auto size-28">
              <div className="ball-face">
                <Check aria-hidden className="size-12 stroke-[3]" />
              </div>
            </div>
            <p className="font-title text-3xl text-title">You are in, Ana!</p>
            <p className="text-lg text-ink/80">The game starts by itself.</p>
          </>
        ) : (
          <>
            <p className="font-title text-3xl text-title">Join the game</p>
            <p className="text-left font-bold">Your name</p>
            <div className="field flex items-center text-left text-xl">
              {"Ana".slice(0, second)}
            </div>
            <Button size="lg">Join</Button>
          </>
        )}
      </Phone>
    </Center>
  );
}

export function CallScene({ second }: SceneProps) {
  const calls = Math.min(5, Math.ceil(second / 2));
  const called = demoBalls.slice(0, calls);
  return (
    <Game calls={calls}>
      {/* No fixed height on a phone: the lower part is cut off there. */}
      <div className="lg:flex lg:h-full lg:flex-col">
        <GameNews
          prize={demoPrize}
          close={countClose([demoCard], anyLine, called)}
        />
        <Board />
      </div>
    </Game>
  );
}

export function MarkScene({ second }: SceneProps) {
  // Every mark comes one second after its ball.
  const calls = Math.min(demoBalls.length, 5 + Math.ceil(second / 2));
  const marks = demoBalls.slice(0, 5 + Math.floor(second / 2));
  const sent = second > 5;
  return (
    <Game calls={calls}>
      <Center>
        <div className="hidden h-56 w-[26rem] lg:block">
          <CalledBalls />
        </div>
        <Phone>
          <PlayCard
            card={demoCard}
            label="Card"
            marks={marks}
            onPress={() => {}}
          />
          <p className="font-bold text-title">
            {sent
              ? "Sent. The organizer is checking your card."
              : "Tap a called number to mark it."}
          </p>
          <Button
            className={cn(
              "h-14 font-title text-2xl",
              second === 5 && "scale-95 ring-4 ring-white",
              sent && "opacity-45",
            )}
          >
            BINGO!
          </Button>
        </Phone>
      </Center>
    </Game>
  );
}

export function CheckScene({ second }: SceneProps) {
  const result = verifyCard(demoCard, anyLine, demoBalls);
  if (second < 2) {
    return (
      <Center>
        <Button size="lg" className="motion-safe:animate-pulse">
          <BellRing /> 1 BINGO! report
        </Button>
      </Center>
    );
  }
  const accepted = second > 5;
  return (
    <Center>
      <div className="flex w-full max-w-md flex-col gap-4 rounded-xl border-2 border-accent/60 bg-panel p-5">
        <p className="flex items-center gap-2 text-xl font-bold">
          <CircleCheck aria-hidden className="size-7 text-green-300" />
          {cardLabel(demoCard)}
          {accepted && <span className="text-title">Accepted</span>}
        </p>
        <p className="text-lg">Right: completed on call 7, N41.</p>
        <div className="flex flex-wrap gap-2">
          <Button
            className={cn(
              second === 5 && "scale-95 ring-4 ring-white",
              accepted && "opacity-45",
            )}
          >
            Accept
          </Button>
          <Button variant="secondary">Reject</Button>
          {accepted && <Button>Celebrate</Button>}
        </div>
      </div>
      <div className="hidden lg:block">
        <CardPreview
          card={demoCard}
          calledBalls={demoBalls}
          squares={"squares" in result ? result.squares : []}
        />
      </div>
    </Center>
  );
}

export function CelebrateScene() {
  return (
    // It is made for the full height of the screen.
    <div className="h-full lg:[zoom:0.75]">
      <BingoSplash
        effects={["confetti", "fireworks"]}
        winners={[{ id: demoCard.id, name: demoCard.name }]}
        prize={demoPrize}
      />
    </div>
  );
}
