import { useEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import {
  Maximize,
  Minimize,
  Play,
  QrCode,
  RotateCcw,
  Square,
  Trophy,
  UserPlus,
  WifiOff,
  X,
} from "lucide-react";
import { useAppContext } from "@/AppContext";
import BingoDialog from "@/components/layout/BingoDialog";
import Celebration from "@/components/layout/BingoDialog/Celebration";
import Settings from "@/components/layout/Settings";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import type { PlayerCard } from "@/utils/cards";
import { drawBall } from "@/utils/drawBall";
import useFinishGame from "@/hooks/useFinishGame";
import useInterval from "@/hooks/useInterval";
import useReports from "@/hooks/useReports";
import useWinners from "@/hooks/useWinners";
import { MAX_PAUSE, MIN_PAUSE } from "@/utils/settings";
import { shortcutFor, shortcuts, type ShortcutId } from "@/utils/shortcuts";
import { MAX_WINNERS } from "@/utils/snapshot";
import { callLength, playCall, playShaker, stopShaker } from "@/utils/sound";
import ControlsDrawer from "./ControlsDrawer";
import NextCall, { type LastCall } from "./NextCall";
import WinnerNotice from "./WinnerNotice";

/** Added to the auto pause when a ball completes a card, for time to claim. */
const CLAIM_PAUSE = 4000;

export default function BallCaller({
  shown,
  controlsOpen,
  setControlsOpen,
  menuRef,
  openLink,
  published,
  onDashboard,
}: {
  shown: boolean;
  controlsOpen: boolean;
  setControlsOpen: (open: boolean) => void;
  menuRef: RefObject<HTMLButtonElement>;
  openLink: () => void;
  /** False when the player page does not get updates. */
  published: boolean;
  onDashboard: () => void;
}) {
  const {
    calledBalls,
    setCalledBalls,
    shaking,
    setShaking,
    sound,
    bingoCard,
    round,
    enabledLetters,
    pause,
    setPause,
    cardMode,
    joinOpen,
    setJoinOpen,
    celebrating,
    setCelebrating,
    setCelebrated,
  } = useAppContext();
  const { finishGame, closeGame } = useFinishGame();
  const [lastCall, setLastCall] = useState<LastCall>({
    start: 0,
    sounds: 0,
    end: 0,
  });
  const speaking = lastCall.end === null;
  const [isAutoCalling, setisAutoCalling] = useState<boolean>(false);
  const [bingoView, setBingoView] = useState<"check" | "winners" | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  // Counts the arrow key presses, so each one shows the pause again.
  const [pauseShown, setPauseShown] = useState<number>(0);
  const controlsRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLHeadingElement>(null);

  const hasBallsLeft = drawBall(enabledLetters, calledBalls) !== undefined;

  const canClaim = useWinners().some(
    ({ state, callNumber }) =>
      state === "won" && callNumber === calledBalls.length,
  );
  const wait = pause + (canClaim && !shaking ? CLAIM_PAUSE : 0);

  const callBall = async () => {
    if (speaking) return;

    const calledBall = drawBall(enabledLetters, calledBalls);
    if (!calledBall) {
      setisAutoCalling(false);
      return;
    }

    const call = { start: performance.now(), sounds: callLength(calledBall) };
    setLastCall({ ...call, end: null });
    // The number stays secret, also for the TV and the phones, until it is over.
    setShaking(sound.shaker);
    const out = await playShaker();
    setShaking(false);
    if (out) {
      setCalledBalls([...calledBalls, calledBall]);
      await playCall(calledBall);
    }
    setLastCall({ ...call, end: performance.now() });
  };

  // Compares with the pause of this moment, so a change counts at once.
  const autoCall = () => {
    if (performance.now() - (lastCall.end ?? 0) >= wait) void callBall();
  };

  const resetBalls = () => {
    if (confirm("Reset the balls? This game is saved to the history.")) {
      finishGame();
    }
  };

  const cancelGame = () => {
    const ok = confirm(
      "Cancel this game? It is not saved. The called balls are cleared, and players keep their cards.",
    );
    if (!ok) return;
    setControlsOpen(false);
    closeGame(false);
    onDashboard();
  };

  useInterval(autoCall, 100, isAutoCalling);

  // Every BINGO! from a phone stops the calls, so it can be checked first.
  const reports = useReports().filter(({ status }) => status === "waiting");
  const waitingIds = reports.map(({ card }) => card.id).join();
  useEffect(() => {
    if (!waitingIds) return;
    setisAutoCalling(false);
    stopShaker();
  }, [waitingIds]);

  // A ball of the old game or pattern must not come out in the new one.
  useEffect(() => stopShaker, [round, bingoCard]);

  const celebrate = (winners: PlayerCard[]) => {
    setisAutoCalling(false);
    setBingoView(null);
    setCelebrated((ids) => [...ids, ...winners.map(({ id }) => id)]);
    // shortcut: 20 names, show them in turns if more ever win at once
    setCelebrating(
      winners
        .slice(0, MAX_WINNERS)
        .map(({ id, name }) => ({ id, name: name.trim() })),
    );
  };

  const openBingo = () => {
    setisAutoCalling(false);
    stopShaker();
    setBingoView("check");
  };

  const closeControls = () => {
    if (controlsRef.current?.contains(document.activeElement)) {
      menuRef.current?.focus();
    }
    setControlsOpen(false);
  };

  const toggleFullscreen = () => {
    const change = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    change.catch((error) => console.warn("Could not go fullscreen", error));
  };

  const changePause = (change: number) => {
    setPause((current) =>
      Math.min(MAX_PAUSE, Math.max(MIN_PAUSE, current + change)),
    );
    setPauseShown((count) => count + 1);
  };

  const actions: Record<ShortcutId, () => void> = {
    call: callBall,
    auto: () => setisAutoCalling(!isAutoCalling),
    bingo: openBingo,
    controls: () => (controlsOpen ? closeControls() : setControlsOpen(true)),
    close: closeControls,
    longer: () => changePause(1000),
    shorter: () => changePause(-1000),
    fullscreen: toggleFullscreen,
    reset: resetBalls,
    help: () => {
      flushSync(() => setControlsOpen(true));
      helpRef.current?.focus();
    },
  };
  // The buttons and the shortcuts share these rules.
  const disabled = {
    call: isAutoCalling || speaking || !hasBallsLeft,
    auto: !isAutoCalling && !hasBallsLeft,
    bingo: !calledBalls.length,
    close: !controlsOpen,
    fullscreen: !document.fullscreenEnabled,
    reset: isAutoCalling || !calledBalls.length,
  };

  // Set up again on every render, so the keys always see the current game.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const shortcut = shortcutFor(event, {
        gameShown: shown,
        typing: target.matches("input, textarea, select"),
        dialogOpen: document.querySelector("dialog[open]") !== null,
        onPatternSquare: target.closest(".pattern button") !== null,
        disabled,
      });
      if (!shortcut) return;
      event.preventDefault();
      if (shortcut !== "swallow") actions[shortcut]();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!pauseShown) return;
    const id = setTimeout(() => setPauseShown(0), 2000);
    return () => clearTimeout(id);
  }, [pauseShown]);

  let hint = "";
  if (!enabledLetters.length) hint = "Mark a pattern on the card to start.";
  else if (!hasBallsLeft) hint = "All balls for this pattern are called.";

  const nextCall = isAutoCalling && hasBallsLeft && (
    <NextCall lastCall={lastCall} pause={wait} />
  );
  const pauseText = `Auto pause: ${pause / 1000}s`;

  return (
    <>
      <div ref={controlsRef}>
        <ControlsDrawer open={controlsOpen} onClose={closeControls}>
          <Button variant="secondary" onClick={openLink}>
            <QrCode /> Display link
          </Button>
          <div className="flex items-center gap-4">
            <span className="whitespace-nowrap text-sm">{pauseText}</span>
            <Slider
              aria-label="Pause between auto calls"
              max={MAX_PAUSE}
              min={MIN_PAUSE}
              step={1000}
              value={[pause]}
              onValueChange={(value) => setPause(value[0])}
              className="cursor-pointer"
            />
          </div>
          {nextCall && <div className="flex">{nextCall}</div>}
          <div className="grid grid-cols-2 gap-3">
            <Button
              onClick={actions.fullscreen}
              variant="secondary"
              className="px-2"
              aria-pressed={isFullscreen}
              disabled={disabled.fullscreen}
            >
              {isFullscreen ? <Minimize /> : <Maximize />} Fullscreen
            </Button>
            <Settings />
          </div>
          <div className="mt-1 border-t border-ink/20 pt-3 text-sm">
            <h3
              ref={helpRef}
              tabIndex={-1}
              className="mb-1 font-bold focus:outline-none"
            >
              Shortcut keys
            </h3>
            <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-0.5">
              {shortcuts.map(({ id, label, text }) => (
                <div key={id} className="contents">
                  <dt>
                    <kbd className="inline-block min-w-6 rounded border border-ink/40 px-1.5 text-center font-sans text-xs font-bold">
                      {label}
                    </kbd>
                  </dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mt-auto border-t border-ink/20 pt-4">
            <div className="grid grid-cols-[auto_1fr] gap-3">
              <Button
                onClick={actions.reset}
                variant="destructive"
                disabled={disabled.reset}
              >
                <RotateCcw /> Reset
              </Button>
              <Button onClick={cancelGame} variant="destructive">
                <X /> Cancel game
              </Button>
            </div>
            <p className="mt-2 text-sm text-ink/80">
              Reset saves the game and starts the next one. Cancel does not save
              it.
            </p>
          </div>
        </ControlsDrawer>
      </div>

      <div className="sticky bottom-0 z-20 order-last flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-t border-accent/50 bg-page p-2 lg:static lg:-mx-3 lg:mt-3 lg:px-3">
        <Button
          onClick={actions.call}
          variant={reports.length || isAutoCalling ? "secondary" : "default"}
          className="min-w-28 flex-1 text-xl sm:flex-none"
          disabled={disabled.call}
        >
          Call
        </Button>
        <Button
          onClick={actions.auto}
          variant={isAutoCalling ? "default" : "secondary"}
          className="min-w-28"
          disabled={disabled.auto}
        >
          {isAutoCalling ? (
            <>
              <Square /> Stop auto
            </>
          ) : (
            <>
              <Play /> Auto
            </>
          )}
        </Button>
        <Button
          onClick={actions.bingo}
          variant="secondary"
          disabled={disabled.bingo}
        >
          <Trophy /> BINGO!
        </Button>
        {cardMode === "app" && !calledBalls.length && (
          <Button variant="secondary" onClick={() => setJoinOpen(!joinOpen)}>
            <UserPlus /> {joinOpen ? "Close joining" : "Let more players join"}
          </Button>
        )}
        <div role="status">
          <WinnerNotice
            onOpen={() => {
              openBingo();
              setBingoView("winners");
            }}
            onOpenReports={openBingo}
          />
        </div>
        {!published && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-md bg-red-950 px-3 py-2 text-red-100"
          >
            <WifiOff className="size-4 shrink-0" aria-hidden />
            Players are not updating
          </p>
        )}
        <p role="status" className="flex items-center gap-2">
          <span
            aria-hidden
            className={cn(
              "size-2.5 rounded-full border border-ink/70",
              isAutoCalling && "border-accent bg-accent",
            )}
          />
          {pauseShown
            ? pauseText
            : `Auto-calling ${isAutoCalling ? "on" : "off"}`}
          {hint && <strong className="text-title">{hint}</strong>}
        </p>
        {nextCall}
        {!calledBalls.length && (
          <p className="ml-auto hidden text-ink/75 xl:block">
            Space calls a ball, M opens the controls, ? shows all keys
          </p>
        )}
      </div>

      {bingoView && (
        <BingoDialog
          winnersOpen={bingoView === "winners"}
          onClose={() => setBingoView(null)}
          onCelebrate={celebrate}
        />
      )}
      {celebrating && (
        <Celebration
          winners={celebrating}
          onClose={() => {
            setCelebrating(null);
            onDashboard();
          }}
        />
      )}
    </>
  );
}
