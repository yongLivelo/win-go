import { createHash, createHmac } from "node:crypto";
import {
  cleanName,
  isPlayerCards,
  isSameName,
  MAX_CARDS,
  MAX_NAME,
  type PlayerCard,
} from "../src/utils/cards.ts";
import { isDecision, type Report } from "../src/utils/reports.ts";

/**
 * The cards, the secret part of their links, the players who just joined, and
 * the BINGO! reports. Only in memory: after a restart the organizer's browser
 * sends the cards again, and the phones their open reports.
 */
export const createCardDesk = (key: string) => {
  let version = "";
  let round = -1;
  const cards = new Map<string, PlayerCard>();
  /** Names by token, until the organizer's browser has made their cards. */
  const joined = new Map<string, string>();
  const reports = new Map<string, Omit<Report, "id">>();
  const opened = new Set<string>();

  /** Made from the squares too, so an old link never opens a new card. */
  const tokenOf = ({ id, grid, token }: PlayerCard) =>
    token ??
    createHmac("sha256", key)
      .update(JSON.stringify([id, grid]))
      .digest("hex")
      .slice(0, 32);

  return {
    version: () => version,
    /** False from a restart until the organizer's browser sent the cards. */
    ready: () => version !== "",
    setCards: (value: unknown) => {
      if (!isPlayerCards(value) || value.length > MAX_CARDS) return null;
      cards.clear();
      for (const card of value) cards.set(tokenOf(card), card);
      for (const token of cards.keys()) joined.delete(token);
      version = createHash("sha256")
        .update(JSON.stringify(value))
        .digest("hex")
        .slice(0, 16);
      const links = Object.fromEntries(
        Array.from(cards, ([token, { id }]) => [id, token]),
      );
      return { version, links };
    },
    /** The name, or the status code of the problem. */
    join: (token: string, text: string) => {
      const known = cards.get(token)?.name ?? joined.get(token);
      // The phone did not get the first answer and sent it again.
      if (known !== undefined) return known;
      const name = cleanName(text);
      if (!name || name.length > MAX_NAME) return 400;
      const names = [
        ...Array.from(cards.values(), (card) => card.name),
        ...joined.values(),
      ];
      if (names.some((other) => isSameName(other, name))) return 409;
      if (names.length >= MAX_CARDS) return 507;
      joined.set(token, name);
      return name;
    },
    joined: () => Array.from(joined, ([token, name]) => ({ token, name })),
    isWaiting: (token: string) => joined.has(token),
    /** A new game forgets the reports of the last one. */
    startRound: (newRound: number) => {
      if (newRound === round) return;
      round = newRound;
      reports.clear();
    },
    find: (token: string) => {
      const card = cards.get(token);
      if (!card) return undefined;
      const { id, name, grid } = card;
      return { id, name, grid, report: reports.get(token)?.status ?? null };
    },
    markOpened: (token: string) => void opened.add(token),
    /** The numbers of the cards that a phone asked for. */
    opened: () =>
      Array.from(cards).flatMap(([token, { id }]) =>
        opened.has(token) ? [id] : [],
      ),
    /** One per card. After a rejection the player can report again. */
    report: (token: string, calls: number) => {
      const last = reports.get(token);
      if (last && last.status !== "rejected") return;
      reports.delete(token);
      reports.set(token, { calls, status: "waiting" });
    },
    reports: (): Report[] =>
      Array.from(reports).flatMap(([token, report]) => {
        const card = cards.get(token);
        return card ? [{ id: card.id, ...report }] : [];
      }),
    decide: (value: unknown) => {
      if (!isDecision(value)) return false;
      for (const [token, report] of reports) {
        if (cards.get(token)?.id !== value.id) continue;
        report.status = value.status;
        return true;
      }
      return false;
    },
  };
};
export type CardDesk = ReturnType<typeof createCardDesk>;
