import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cleanName, MAX_NAME } from "@/utils/cards";
import type { Snapshot } from "@/utils/snapshot";
import { ask } from "./ask";
import HowToPlay from "./HowToPlay";
import Message from "./Message";

const problemOf = (status: number, name: string) => {
  if (status === 400) return "Type your name.";
  if (status === 403)
    return "Joining was just closed. Keep this page open to join the next game.";
  if (status === 409) {
    return `The name ${name} is already taken. Add your last name or a nickname. If that was you on another phone, ask the organizer for your QR code.`;
  }
  if (status === 507) return "The game is full. Ask the organizer.";
  return "That did not work. Check your connection, then try again.";
};

/** Where everybody with the invite link starts. */
export default function JoinForm({
  game,
  token,
  board,
  again,
  onJoin,
}: {
  game: Snapshot;
  /** Made by this phone, so sending it twice does not take the name twice. */
  token: string;
  board: ReactNode;
  /** True when this phone was in the game before. */
  again: boolean;
  onJoin: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");

  if (!game.joinOpen) {
    if (!game.started) {
      return (
        <Message
          title="Waiting for the game to start"
          text="Keep this page open. The board appears by itself."
        />
      );
    }
    return (
      <>
        {game.joinable && (
          <p role="status" className="p-3 text-center font-bold text-title">
            A game is going on. Keep this page open to join the next one.
          </p>
        )}
        {board}
      </>
    );
  }

  const join = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    setProblem("");
    const { status, body } = await ask(
      `card/${token}/join`,
      "POST",
      name,
    ).catch(() => ({ status: 0, body: null }));
    setSending(false);
    if (body) onJoin(body.name);
    else setProblem(problemOf(status, cleanName(name)));
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center p-6">
      <form onSubmit={join} className="flex flex-col gap-4">
        <h2 className="font-title text-4xl text-title">Join the game</h2>
        <p>
          {again
            ? "You are not in the game anymore. You can join again."
            : "Type your name to play bingo on this phone."}
        </p>
        <label className="flex flex-col gap-2 font-bold">
          Your name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={MAX_NAME}
            autoComplete="name"
            required
            className="field h-14 w-full text-xl"
          />
        </label>
        <Button type="submit" size="lg" disabled={sending}>
          {sending ? "Joining..." : "Join"}
        </Button>
        <HowToPlay />
        <p role="alert" className="min-h-12 font-bold text-title">
          {problem}
        </p>
      </form>
    </main>
  );
}
