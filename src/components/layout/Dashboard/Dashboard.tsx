import { useState, type ReactNode } from "react";
import { Check, QrCode, Tv } from "lucide-react";
import { useAppContext, usePlayerCards } from "@/AppContext";
import Cards from "@/components/layout/Cards";
import Footer from "@/components/layout/Footer";
import PatternEditor from "@/components/layout/Pattern";
import PatternPresets from "@/components/layout/Pattern/PatternPresets";
import InviteDialog from "@/components/layout/PlayerLink/InviteDialog";
import PublicAddress from "@/components/layout/PlayerLink/PublicAddress";
import CelebrationPicker from "@/components/layout/Settings/CelebrationPicker";
import SoundControls from "@/components/layout/Settings/SoundControls";
import ThemePicker from "@/components/layout/Settings/ThemePicker";
import { Button } from "@/components/ui/button";
import { usePublished } from "@/PublisherContext";
import useFinishGame from "@/hooks/useFinishGame";
import { cn } from "@/lib/utils";
import { hasMarkedSquares, playersIn } from "@/utils/cards";
import { today, type CardMode } from "@/utils/settings";
import { MAX_PRIZE, MAX_TITLE } from "@/utils/snapshot";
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
    text: "Players join with their phone, or you print cards. The app tells you privately who has won.",
  },
];

function Section({
  title,
  step,
  done,
  children,
}: {
  title: string;
  /** Only for what must be ready before the game starts. */
  step?: number;
  done?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={step ? `step-${step}` : undefined}
      tabIndex={step ? -1 : undefined}
      className="flex scroll-mt-4 flex-col gap-4 rounded-xl border border-ink/20 bg-panel p-4 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
    >
      <h2 className="flex items-center gap-3 font-title text-2xl text-title">
        {step && (
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-accent font-sans text-lg font-bold",
              done && "bg-accent text-accent-ink",
            )}
          >
            {done ? (
              <Check role="img" aria-label="Done:" className="size-5" />
            ) : (
              step
            )}
          </span>
        )}
        {title}
      </h2>
      {children}
    </section>
  );
}

/** The first screen: everything about the event, before and between games. */
export default function Dashboard({
  onGame,
  openLink,
}: {
  onGame: () => void;
  openLink: () => void;
}) {
  const app = useAppContext();
  const { playerCards } = usePlayerCards();
  const { closeGame } = useFinishGame();
  const { state } = usePublished();
  const [inviting, setInviting] = useState(false);
  const joined = playersIn(playerCards).length;
  const calls = app.calledBalls.length;

  const patternReady = hasMarkedSquares(app.bingoCard);
  const cardsReady = app.cardMode === "own" || playerCards.length > 0;
  const nextStep = !patternReady ? 2 : !cardsReady ? 3 : null;

  let status = "Ready to start.";
  if (calls) {
    status = `A game is in progress: ${calls} ${calls === 1 ? "ball" : "balls"} called.`;
  } else if (app.live) status = "The game is open. No balls called yet.";
  else if (!patternReady) status = "Next: mark the winning pattern.";
  else if (!cardsReady) status = "Next: invite players, or print cards.";
  else if (joined) {
    status = `${joined} ${joined === 1 ? "player" : "players"} joined. Ready to start.`;
  }

  const start = () => {
    if (nextStep) {
      const section = document.getElementById(`step-${nextStep}`)!;
      section.focus({ preventScroll: true });
      return section.scrollIntoView();
    }
    // Fixed now, so games after midnight keep the date of the event.
    app.setDate(app.date || today());
    app.setJoinOpen(false);
    app.setLive(true);
    onGame();
  };

  const setUpNewGame = () => {
    const ok = confirm(
      calls
        ? "End this game? It is saved to the history, and players see that the next game is not started yet."
        : "Set up a new game? Players see that it is not started yet.",
    );
    if (ok) closeGame();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Relative, or hidden inputs far down make the whole page scroll too. */}
      <main className="relative mx-auto grid min-h-0 w-full max-w-[90rem] flex-1 content-start gap-4 overflow-auto p-4 motion-safe:scroll-smooth lg:grid-cols-2 lg:px-6">
        <Section step={1} done={app.title.trim() !== ""} title="Event">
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
          <label className="flex flex-col gap-1">
            <span className="font-bold">
              Prize for the next game (optional)
            </span>
            <input
              value={app.prize}
              maxLength={MAX_PRIZE}
              onChange={(event) => app.setPrize(event.target.value)}
              placeholder="e.g. Grocery basket"
              className="field w-full"
            />
            <span className="text-ink/80">
              Everybody sees it during the game and when you celebrate.
            </span>
          </label>
          <ThemePicker />
        </Section>

        <Section step={2} done={patternReady} title="Winning pattern">
          <PatternPresets />
          <div className="mx-auto grid w-full max-w-80 flex-1 lg:min-h-96 lg:max-w-96">
            <PatternEditor />
          </div>
        </Section>

        <div className="lg:col-span-2">
          <Section step={3} done={cardsReady} title="Players and cards">
            <p className="font-bold">Which cards do players use?</p>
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
                    className="mt-0.5 size-5 shrink-0 accent-[rgb(var(--accent))]"
                    checked={app.cardMode === id}
                    onChange={() => app.setCardMode(id)}
                  />
                  <span>
                    <span className="block font-bold">{name}</span>
                    <span className="text-ink/80">{text}</span>
                  </span>
                </label>
              ))}
            </div>
            {app.cardMode === "app" && <Cards />}
          </Section>
        </div>

        <div className="lg:col-span-2">
          <Section title="TV and links">
            <PublicAddress />
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" onClick={openLink}>
                <Tv /> Display link
              </Button>
              <p className="text-ink/80">
                For the TV and for people who only watch. Until you start the
                game, they see who has joined. The TV window also shows a QR
                code to join.
              </p>
            </div>
            {app.cardMode === "app" && (
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0 accent-[rgb(var(--accent))]"
                  checked={app.suspense}
                  onChange={(event) => app.setSuspense(event.target.checked)}
                />
                <span>
                  <span className="block font-bold">
                    Show how many players are close to BINGO!
                  </span>
                  <span className="text-ink/80">
                    Counts players who need one more number, or none, so it
                    never tells that somebody has won. No names. Printed cards
                    count too, also the ones nobody uses.
                  </span>
                </span>
              </label>
            )}
          </Section>
        </div>

        <Section title="Calling and sound (optional)">
          <SoundControls />
        </Section>

        <Section title="Celebration (optional)">
          <CelebrationPicker />
        </Section>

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
        <p role="status" className="mr-auto text-lg font-bold text-title">
          {status}
        </p>
        {(app.live || calls > 0) && (
          <Button variant="secondary" onClick={setUpNewGame}>
            Set up a new game
          </Button>
        )}
        {app.cardMode === "app" && (
          <Button
            variant={nextStep === 3 ? "default" : "secondary"}
            onClick={() => setInviting(true)}
            disabled={state === "refused" || state === "lost"}
          >
            <QrCode /> Invite players
          </Button>
        )}
        {app.live ? (
          <Button onClick={onGame}>Back to the game</Button>
        ) : (
          <Button variant={nextStep ? "secondary" : "default"} onClick={start}>
            Start the game
          </Button>
        )}
      </div>
      {inviting && <InviteDialog onClose={() => setInviting(false)} />}
    </div>
  );
}
