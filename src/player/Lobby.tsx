import useQr from "@/components/layout/PlayerLink/useQr";
import { cn } from "@/lib/utils";
import type { Snapshot } from "@/utils/snapshot";
import Message from "./Message";

/** Before the game: who has joined, and on the TV also how to join. */
export default function Lobby({
  lobby,
  invite,
}: {
  lobby: Snapshot["lobby"];
  /** The invite link for the QR code, or "" to show none. */
  invite: string;
}) {
  const qr = useQr(lobby && invite);

  if (!lobby || (!lobby.count && !invite)) {
    return (
      <Message
        title="Waiting for the game to start"
        text="Keep this page open. The board appears by itself."
      />
    );
  }

  const { count, names } = lobby;
  return (
    <main
      className={cn(
        "grid min-h-0 flex-1 content-center gap-8 p-6 lg:gap-[4vw] lg:px-[4vw]",
        invite && "lg:grid-cols-[auto_minmax(0,1fr)] lg:content-stretch",
      )}
    >
      {invite && (
        <div className="flex flex-col items-center justify-center gap-4 text-center lg:gap-[3vh]">
          <h2 className="font-title text-4xl text-title lg:text-[clamp(2.25rem,7vh,5rem)]">
            Scan to join
          </h2>
          {qr && (
            <img
              src={qr}
              alt="QR code to join the game"
              className="size-64 rounded-xl bg-white lg:size-[min(58vh,42vw)]"
            />
          )}
          <p className="text-lg lg:text-[clamp(1.1rem,3.4vh,2.25rem)]">
            Then type your name
          </p>
        </div>
      )}
      <div
        className={cn(
          "flex min-h-0 min-w-0 flex-col justify-center gap-4 lg:gap-[3vh]",
          !invite && "items-center text-center",
        )}
      >
        <p
          role="status"
          className="shrink-0 font-title text-4xl text-title lg:text-[clamp(2.25rem,7vh,5rem)]"
        >
          {count
            ? `${count} ${count === 1 ? "player" : "players"} joined`
            : "Nobody has joined yet"}
        </p>
        {/* The newest is first, so it is always in view on a full TV. */}
        <ul
          aria-label="Players who joined"
          className={cn(
            "flex min-h-0 flex-wrap content-start gap-2 overflow-hidden font-bold lg:gap-[1.2vh]",
            !invite && "justify-center",
            names.length > 24
              ? "text-base lg:text-[2.4vh]"
              : names.length > 10
                ? "text-lg lg:text-[3.4vh]"
                : "text-2xl lg:text-[5vh]",
          )}
        >
          {names.map((name, i) => (
            <li
              // From the end, because new names come in at the start.
              key={`${names.length - i} ${name}`}
              className="max-w-full rounded-lg border border-accent/60 bg-panel px-[0.6em] py-[0.25em] leading-tight duration-300 animate-in fade-in zoom-in-75 [overflow-wrap:anywhere]"
            >
              {name}
            </li>
          ))}
        </ul>
        <p className="shrink-0 text-lg text-ink/80 lg:text-[clamp(1.1rem,3vh,2rem)]">
          The game starts soon.
        </p>
      </div>
    </main>
  );
}
