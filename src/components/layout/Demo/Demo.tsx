import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import Backdrop from "@/components/layout/Backdrop";
import { Button } from "@/components/ui/button";
import useInterval from "@/hooks/useInterval";
import {
  CallScene,
  CelebrateScene,
  CheckScene,
  InviteScene,
  MarkScene,
  PatternScene,
  type SceneProps,
} from "./scenes";

const SECOND = 1000;

/** The captions name the buttons exactly as they are in the app. */
const scenes: {
  title: string;
  text: ReactNode;
  seconds: number;
  Show: (props: SceneProps) => ReactNode;
}[] = [
  {
    title: "Choose how to win",
    text: (
      <>
        On the Dashboard, press <strong>Any line</strong>,{" "}
        <strong>Four corners</strong>, <strong>X</strong> or{" "}
        <strong>Full card</strong>. You can also type a prize.
      </>
    ),
    seconds: 10,
    Show: PatternScene,
  },
  {
    title: "Invite the players",
    text: (
      <>
        Press <strong>Invite players</strong>. They scan the code with their
        phone and type their name. No phone? Print a card for them.
      </>
    ),
    seconds: 9,
    Show: InviteScene,
  },
  {
    title: "Call the balls",
    text: (
      <>
        Press <strong>Start the game</strong>. Then press the{" "}
        <strong>Space</strong> key for every ball, or <strong>A</strong> to let
        the app call them by itself.
      </>
    ),
    seconds: 11,
    Show: CallScene,
  },
  {
    title: "Players mark their cards",
    text: (
      <>
        They tap every called number. When they have the pattern, they press{" "}
        <strong>BINGO!</strong> on their phone.
      </>
    ),
    seconds: 9,
    Show: MarkScene,
  },
  {
    title: "Check the winner",
    text: (
      <>
        Only you see this. Press <strong>1 BINGO! report</strong>. The app tells
        you if the card is right. Then press <strong>Accept</strong>. Several
        cards can win.
      </>
    ),
    seconds: 9,
    Show: CheckScene,
  },
  {
    title: "Celebrate!",
    text: (
      <>
        Press <strong>Celebrate</strong>, and everybody sees the winner. For the
        next game, press <strong>Set up a new game</strong> on the Dashboard.
      </>
    ),
    seconds: 9,
    Show: CelebrateScene,
  },
];

/** Plays the scenes one after the other. It never touches the real game. */
function DemoDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [{ index, second }, setTime] = useState({ index: 0, second: 0 });
  const [playing, setPlaying] = useState(true);
  const { title, text, seconds, Show } = scenes[index];
  const isLast = index === scenes.length - 1;
  const ended = !playing && isLast && second === seconds - 1;

  useEffect(() => dialogRef.current?.showModal(), []);

  const goTo = (index: number) => {
    setTime({ index, second: 0 });
    setPlaying(true);
  };

  useInterval(
    () => {
      if (second < seconds - 1) setTime({ index, second: second + 1 });
      else if (isLast) setPlaying(false);
      else goTo(index + 1);
    },
    SECOND,
    playing,
  );

  let label = "Play";
  if (playing) label = "Pause";
  else if (ended) label = "Watch again";
  const Icon = playing ? Pause : ended ? RotateCcw : Play;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label="Demo"
      className="h-dvh max-h-none w-screen max-w-none overflow-hidden bg-page p-0 text-ink"
    >
      <div className="isolate flex h-full flex-col">
        <Backdrop />
        {/* Only to look at, and the captions say it all. React 18 has no inert prop. */}
        <div
          {...{ inert: "" }}
          className="relative flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <Show second={second} />
        </div>
        <div className="relative z-10 shrink-0 border-t border-accent/50 bg-page">
          <div className="flex gap-1 px-1 pt-1">
            {scenes.map((scene, i) => (
              <div
                key={scene.title}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-cell"
              >
                <div
                  className="h-full bg-accent"
                  style={{
                    width: `${i < index ? 100 : i > index ? 0 : ((second + 1) / seconds) * 100}%`,
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3 lg:min-h-32 lg:px-6">
            <div aria-live="polite" className="min-w-0 flex-1 basis-96">
              <h2 className="font-title text-2xl text-title lg:text-3xl">
                {index + 1}. {title}
              </h2>
              <p className="mt-1 text-lg leading-snug lg:text-xl [&_strong]:text-title">
                {text}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                disabled={!index}
                onClick={() => goTo(index - 1)}
              >
                <ChevronLeft /> <span className="max-sm:sr-only">Back</span>
              </Button>
              <Button
                autoFocus
                className="min-w-28"
                onClick={() => (ended ? goTo(0) : setPlaying(!playing))}
              >
                <Icon /> {label}
              </Button>
              <Button
                variant="secondary"
                disabled={isLast}
                onClick={() => goTo(index + 1)}
              >
                <span className="max-sm:sr-only">Next</span> <ChevronRight />
              </Button>
              <Button
                variant="secondary"
                onClick={() => dialogRef.current?.close()}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export default function Demo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        className="justify-self-end px-3"
        onClick={() => setOpen(true)}
      >
        <CirclePlay /> Watch demo
      </Button>
      {open && <DemoDialog onClose={() => setOpen(false)} />}
    </>
  );
}
