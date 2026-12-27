import { Flame, Gift } from "lucide-react";

const closeText = (close: number) => {
  if (!close) return "Nobody is close to BINGO! yet";
  return `${close} ${close === 1 ? "player is" : "players are"} close to BINGO!`;
};

/** What the game is played for, and how many are close. Never names. */
export default function GameNews({
  prize,
  close,
}: {
  prize: string;
  close: number | null;
}) {
  if (!prize && close === null) return null;

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-6 border-b border-accent/50 bg-panel px-3 py-1 text-center font-bold lg:gap-x-[4vw] lg:text-[clamp(1.1rem,3vh,2.25rem)] lg:leading-snug [&_svg]:size-[1.1em] [&_svg]:shrink-0">
      {prize && (
        <p className="flex min-w-0 items-center gap-2 text-title">
          <Gift aria-hidden />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            Playing for: {prize}
          </span>
        </p>
      )}
      {close !== null && (
        <p role="status" className="flex items-center gap-2">
          <Flame aria-hidden className={close ? "text-accent" : "opacity-50"} />
          {closeText(close)}
        </p>
      )}
    </div>
  );
}
