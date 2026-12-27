import { useState, type ReactNode } from "react";
import useLocalStorage from "@/hooks/useLocalStorage";
import { isToken } from "@/utils/cards";
import type { Snapshot } from "@/utils/snapshot";
import CardGame from "./CardGame";
import JoinForm from "./JoinForm";

type Me = { token: string; name: string };

const isMe = (value: unknown) => {
  const me = value as Me | null;
  return isToken(me?.token) && typeof me?.name === "string";
};

const newToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

/** The invite link: join with a name once, then play the own card. */
export default function Invited({
  game,
  board,
}: {
  game: Snapshot;
  board: ReactNode;
}) {
  const [me, setMe] = useLocalStorage<Me>(
    "win-go-player",
    // No name yet: not joined.
    { token: newToken(), name: "" },
    isMe,
  );
  const [joins, setJoins] = useState(0);
  const form = (
    <JoinForm
      game={game}
      token={me.token}
      board={board}
      again={Boolean(me.name)}
      onJoin={(name) => {
        setMe({ ...me, name });
        setJoins(joins + 1);
      }}
    />
  );

  return me.name ? (
    <CardGame
      key={`${game.round} ${joins}`}
      token={me.token}
      name={me.name}
      game={game}
      board={board}
      gone={form}
    />
  ) : (
    form
  );
}
