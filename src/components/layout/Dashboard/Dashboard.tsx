import { useState, type ReactNode } from "react";
import { useAppContext, usePlayerCards } from "@/AppContext";
import Cards from "@/components/layout/Cards";
import Footer from "@/components/layout/Footer";
import PatternEditor from "@/components/layout/Pattern";
import PublicAddress from "@/components/layout/PlayerLink/PublicAddress";
import CelebrationPicker from "@/components/layout/Settings/CelebrationPicker";
import SoundControls from "@/components/layout/Settings/SoundControls";
import ThemePicker from "@/components/layout/Settings/ThemePicker";
import { Button } from "@/components/ui/button";
import useFinishGame from "@/hooks/useFinishGame";
import { hasMarkedSquares } from "@/utils/cards";
import { today, type CardMode } from "@/utils/settings";
import { MAX_TITLE } from "@/utils/snapshot";
import History from "./History";

const cardModes: { id: CardMode; name: string; text: string }[] = [
  {
    id: "own",
    name: "Their own cards",
    text: "Players bring cards. The app only calls the balls.",
  },
  {
    id: "app",
    name: "Cards from this app",
    text: "Print cards here. The app tells you privately who has won.",
  },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-ink/20 bg-panel p-4">
      <h2 className="font-title text-2xl text-title">{title}</h2>
      {children}
    </section>
  );
}

/** The first screen: everything about the event, before and between games. */
export default function Dashboard({
  onFinalize,
  onBackToGame,
}: {
  onFinalize: () => void;
  onBackToGame: () => void;
}) {
  const app = useAppContext();
  const { playerCards } = usePlayerCards();
  const finishGame = useFinishGame();
  const [tried, setTried] = useState(false);
  const calls = app.calledBalls.length;

  let problem = "";
  if (!hasMarkedSquares(app.bingoCard)) {
    problem = "Mark the winning pattern first.";
  } else if (app.cardMode === "app" && !playerCards.length) {
    problem = "Create the cards first, or choose that players use their own.";
  }

  const finalize = () => {
    if (problem) return setTried(true);
    // Fixed now, so games after midnight keep the date of the event.
    app.setDate(app.date || today());
    app.setLive(true);
    onFinalize();
  };

  const setUpNewGame = () => {
    const ok = confirm(
      calls
        ? "End this game? It is saved to the history, and players see that the next game is not started yet."
        : "Set up a new game? Players see that it is not started yet.",
    );
    if (!ok) return;
    finishGame();
    app.setCelebrating(false);
    app.setLive(false);
    app.setDate("");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <main className="mx-auto grid min-h-0 w-full max-w-[90rem] flex-1 content-start gap-4 overflow-auto p-4 lg:grid-cols-2 lg:px-6">
        <Section title="Event">
          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <label className="flex flex-col gap-1">
              <span className="font-bold">Title</span>
              <input
                value={app.title}
                maxLength={MAX_TITLE}
                onChange={(event) => app.setTitle(event.target.value)}
                className="field w-full"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-bold">Date</span>
              <input
                type="date"
                value={app.date || today()}
                onChange={(event) => app.setDate(event.target.value)}
                className="field"
              />
            </label>
          </div>
          <ThemePicker />
        </Section>

        <Section title="Winning pattern">
          <p className="text-sm text-ink/80">
            Press the squares a player must fill to win.
          </p>
          <div className="mx-auto grid w-full max-w-80 flex-1 lg:h-96 lg:max-w-96">
            <PatternEditor />
          </div>
        </Section>

        <Section title="Calling and sound">
          <SoundControls />
        </Section>

        <Section title="Celebration">
          <CelebrationPicker />
        </Section>

        <div className="lg:col-span-2">
          <Section title="Player page">
            <PublicAddress />
            <p className="text-sm text-ink/80">
              {app.live
                ? "The link and QR code are under Player link in the game controls."
                : "You get the link and QR code after Finalize. Until then players see “Waiting for the game to start”."}
            </p>
          </Section>
        </div>

        <div className="lg:col-span-2">
          <Section title="Which cards do players use?">
            <div
              role="radiogroup"
              aria-label="Which cards do players use?"
              className="grid gap-3 sm:grid-cols-2"
            >
              {cardModes.map(({ id, name, text }) => (
                <label
                  key={id}
                  className="flex cursor-pointer items-start gap-3 rounded-lg border-2 border-ink/20 bg-board p-3 outline-2 outline-offset-2 outline-white has-[:checked]:border-accent has-[:focus-visible]:outline"
                >
                  <input
                    type="radio"
                    name="card-mode"
                    className="mt-1 size-4 accent-[rgb(var(--accent))]"
                    checked={app.cardMode === id}
                    onChange={() => app.setCardMode(id)}
                  />
                  <span>
                    <span className="block font-bold">{name}</span>
                    <span className="text-sm text-ink/80">{text}</span>
                  </span>
                </label>
              ))}
            </div>
            {app.cardMode === "app" && <Cards />}
          </Section>
        </div>

        <div className="lg:col-span-2">
          <Section title="Finished games">
            <History />
          </Section>
        </div>
        <div className="lg:col-span-2">
          <Footer />
        </div>
      </main>

      <div className="sticky bottom-0 z-10 flex min-h-16 flex-wrap items-center justify-end gap-3 border-t border-accent/50 bg-page px-4 py-2 lg:static lg:px-6">
        <p role="status" className="mr-auto font-bold text-title">
          {(!app.live && tried && problem) ||
            (calls > 0 &&
              `A game is in progress: ${calls} ${calls === 1 ? "ball" : "balls"} called.`)}
        </p>
        {(app.live || calls > 0) && (
          <Button variant="secondary" onClick={setUpNewGame}>
            Set up a new game
          </Button>
        )}
        {app.live ? (
          <Button onClick={onBackToGame}>Back to the game</Button>
        ) : (
          <Button onClick={finalize}>Finalize and get the link</Button>
        )}
      </div>
    </div>
  );
}
