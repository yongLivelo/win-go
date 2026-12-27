import { hasMarkedSquares, winningCards, type PlayerCard } from "./cards.ts";
import type { Pattern } from "./letters.ts";

export type FinishedGame = {
  id: number;
  title: string;
  /** Event date, YYYY-MM-DD. */
  date: string;
  pattern: Pattern;
  calls: number;
  /** Null when the players used their own cards. */
  winners:
    | { id: number; name: string; callNumber: number; ball: number }[]
    | null;
};

/** Newest first. Wrong entries are dropped one by one, not the whole list. */
export const readHistory = (value: unknown): FinishedGame[] =>
  Array.isArray(value)
    ? value.filter(
        (game) =>
          typeof game?.id === "number" &&
          typeof game.title === "string" &&
          typeof game.date === "string" &&
          typeof game.calls === "number" &&
          typeof game.pattern === "object" &&
          game.pattern !== null &&
          (game.winners === null || Array.isArray(game.winners)),
      )
    : [];

/** Adds the game to the history, unless no ball was called. */
export const addGame = (
  history: FinishedGame[],
  game: Pick<FinishedGame, "title" | "date" | "pattern"> & {
    calledBalls: number[];
    cards: PlayerCard[] | null;
  },
): FinishedGame[] => {
  const { calledBalls, cards, ...event } = game;
  if (!calledBalls.length) return history;
  const winners =
    cards &&
    winningCards(cards, game.pattern, calledBalls).map(
      ({ card, callNumber, ball }) => ({
        id: card.id,
        name: card.name.trim(),
        callNumber,
        ball,
      }),
    );
  const id = Math.max(Date.now(), (history[0]?.id ?? 0) + 1);
  return [{ id, ...event, calls: calledBalls.length, winners }, ...history];
};

export const patternText = (pattern: Pattern) =>
  hasMarkedSquares(pattern)
    ? Object.entries(pattern)
        .flatMap(([letter, column]) =>
          column.flatMap((marked, row) =>
            marked ? `${letter}${row + 1}` : [],
          ),
        )
        .join(", ")
    : "None";
