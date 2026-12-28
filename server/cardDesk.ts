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
  /** By token. A player who joined can have several cards. */
  const cards = new Map<string, PlayerCard[]>();
  let total = 0;
  /** Names by token, until the organizer's browser has made their cards. */
  const joined = new Map<string, string>();
  /** By token and card number, because a new card can get an old number. */
  const reports = new Map<string, Report>();
  const opened = new Set<string>();
  /** Why, by token, for the players who are out of this game. */
  const disqualified = new Map<string, string>();

  /** Made from the squares too, so an old link never opens a new card. */
  const tokenOf = ({ id, grid, token }: PlayerCard) =>
    token ??
    createHmac("sha256", key)
      .update(JSON.stringify([id, grid]))
      .digest("hex")
      .slice(0, 32);

  const keyOf = (token: string, id: number) => `${token}/${id}`;

  /** Reports whose card still exists. */
  const openReports = () =>
    Array.from(cards).flatMap(([token, own]) =>
      own.flatMap(({ id }) => reports.get(keyOf(token, id)) ?? []),
    );

  return {
    version: () => version,
    /** False from a restart until the organizer's browser sent the cards. */
    ready: () => version !== "",
    setCards: (value: unknown) => {
      if (!isPlayerCards(value) || value.length > MAX_CARDS) return null;
      cards.clear();
      total = value.length;
      for (const card of value) {
        const token = tokenOf(card);
        cards.set(token, [...(cards.get(token) ?? []), card]);
      }
      for (const token of cards.keys()) joined.delete(token);
      version = createHash("sha256")
        .update(JSON.stringify(value))
        .digest("hex")
        .slice(0, 16);
      const links = Object.fromEntries(
        Array.from(cards).flatMap(([token, own]) =>
          own.map(({ id }) => [id, token]),
        ),
      );
      return { version, links };
    },
    /** The name, or the status code of the problem. */
    join: (token: string, text: string) => {
      const known = cards.get(token)?.[0].name ?? joined.get(token);
      // The phone did not get the first answer and sent it again.
      if (known !== undefined) return known;
      const name = cleanName(text);
      if (!name || name.length > MAX_NAME) return 400;
      const names = [
        ...Array.from(cards.values(), ([card]) => card.name),
        ...joined.values(),
      ];
      if (names.some((other) => isSameName(other, name))) return 409;
      if (total + joined.size >= MAX_CARDS) return 507;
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
      disqualified.clear();
    },
    find: (token: string) => {
      const own = cards.get(token);
      return (
        own && {
          name: own[0].name,
          disqualified: disqualified.get(token) ?? null,
          cards: own.map(({ id, grid }) => ({
            id,
            grid,
            report: reports.get(keyOf(token, id))?.status ?? null,
          })),
        }
      );
    },
    markOpened: (token: string) => void opened.add(token),
    /** The numbers of the cards that a phone asked for. */
    opened: () =>
      Array.from(cards).flatMap(([token, own]) =>
        opened.has(token) ? own.map(({ id }) => id) : [],
      ),
    /** One per card. After a rejection the player can report again. */
    report: (token: string, id: number, calls: number) => {
      if (!cards.get(token)?.some((card) => card.id === id)) return false;
      if (disqualified.has(token)) return true;
      const key = keyOf(token, id);
      const last = reports.get(key);
      if (last && last.status !== "rejected") return true;
      reports.delete(key);
      reports.set(key, { id, calls, status: "waiting" });
      return true;
    },
    /** In the order they came in. */
    reports: (): Report[] => {
      const open = new Set(openReports());
      return Array.from(reports.values()).filter((report) => open.has(report));
    },
    decide: (value: unknown) => {
      if (!isDecision(value)) return false;
      const report = openReports().find(({ id }) => id === value.id);
      if (!report) return false;
      const [token, own] = Array.from(cards).find(([, own]) =>
        own.some(({ id }) => id === value.id),
      )!;
      const others = own.flatMap(
        ({ id }) => reports.get(keyOf(token, id)) ?? [],
      );
      if (value.status === "disqualified") {
        disqualified.set(token, cleanName(value.reason ?? ""));
        for (const other of others) {
          if (other.status === "waiting") other.status = "disqualified";
        }
      } else if (report.status === "disqualified") {
        // Any other answer takes it back, for all cards of the player.
        disqualified.delete(token);
        for (const other of others) {
          if (other.status === "disqualified") other.status = "rejected";
        }
      }
      report.status = value.status;
      return true;
    },
  };
};
export type CardDesk = ReturnType<typeof createCardDesk>;
