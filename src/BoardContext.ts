import { createContext, useContext } from "react";
import type { Pattern } from "@/utils/letters";

/** What the board parts show, on the organizer's screen and the player page. */
interface Board {
  calledBalls: number[];
  /** While the balls shake, before the next one comes out. */
  shaking: boolean;
  bingoCard: Pattern;
  enabledLetters: string[];
}

export const BoardContext = createContext<Board | undefined>(undefined);

export const useBoard = () => {
  const board = useContext(BoardContext);
  if (!board) throw new Error("useBoard must be used within a BoardContext");
  return board;
};
