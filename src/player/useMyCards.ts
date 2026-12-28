import { useCallback, useEffect, useState } from "react";
import useLocalStorage from "@/hooks/useLocalStorage";
import { ask } from "./ask";
import { isReportStatus, type ReportStatus } from "@/utils/reports";
import type { PlayerCard } from "@/utils/cards";
import { isBallList, isRound, type Snapshot } from "@/utils/snapshot";

const ASK_WAITING = 2000;
const ASK_IDLE = 15_000;

/** By card number. */
type Reports = Record<number, ReportStatus>;
/** The marked numbers, by card number. */
type Marks = Record<number, number[]>;
type Saved = { round: number; marks: Marks; reports: Reports };
type Answer = {
  name: string;
  /** The reason, or null when the player is still in the game. */
  disqualified: string | null;
  cards: { id: number; grid: number[][]; report: ReportStatus | null }[];
};

const clean = (round: number): Saved => ({ round, marks: {}, reports: {} });

const isSaved = (value: unknown) => {
  const saved = value as Saved | null;
  return (
    isRound(saved?.round) &&
    typeof saved?.marks === "object" &&
    saved.marks !== null &&
    Object.values(saved.marks).every(isBallList) &&
    typeof saved?.reports === "object" &&
    saved.reports !== null &&
    Object.values(saved.reports).every(isReportStatus)
  );
};

/**
 * The cards of this phone. The marks are kept only here, also after a refresh.
 * Each card has its own: players must find a number on every card themselves.
 */
export default function useMyCards(
  token: string,
  { round, started }: Snapshot,
) {
  const url = `card/${encodeURIComponent(token)}`;
  const [cards, setCards] = useState<PlayerCard[]>([]);
  const [gone, setGone] = useState(false);
  // shortcut: a restarted server forgets it, then the organizer decides again
  const [disqualified, setDisqualified] = useState<string | null>(null);
  const [saved, setSaved] = useLocalStorage<Saved>(
    `win-go-card-${token}`,
    clean(round),
    isSaved,
  );
  // A new game starts with clean cards.
  const { marks, reports } = saved.round === round ? saved : clean(round);

  const update = useCallback(
    (change: (now: Saved) => Partial<Saved>) =>
      setSaved((last) => {
        const now = last.round === round ? last : clean(round);
        return { ...now, ...change(now) };
      }),
    [round, setSaved],
  );

  const accept = useCallback(
    ({ cards, disqualified }: Answer) => {
      setDisqualified(disqualified);
      update(({ reports }) => ({
        reports: cards.reduce(
          (all, { id, report }) => (report ? { ...all, [id]: report } : all),
          reports,
        ),
      }));
    },
    [update],
  );

  const sendReport = useCallback(
    async (id: number) => {
      const { body } = await ask(
        `${url}/bingo?round=${round}&card=${id}`,
        "POST",
      );
      if (!body) throw new Error("The report was refused");
      accept(body);
    },
    [url, round, accept],
  );

  /** The numbers of the cards that wait for an answer, as one text. */
  const waiting = Object.keys(reports)
    .filter((id) => reports[Number(id)] === "waiting")
    .join();
  useEffect(() => {
    let timer = 0;
    let stopped = false;
    const load = async () => {
      let wait = waiting ? ASK_WAITING : ASK_IDLE;
      try {
        const { status, body } = await ask(url);
        if (stopped) return;
        setGone(status === 404);
        if (!body) throw new Error(`Status ${status}`);
        const { name, cards }: Answer = body;
        setCards(cards.map(({ id, grid }) => ({ id, name, grid })));
        accept(body);
        // The server was restarted and forgot the reports, so send them again.
        const ids = waiting.split(",");
        for (const { id, report } of cards) {
          if (!report && ids.includes(String(id))) await sendReport(id);
        }
      } catch {
        wait = ASK_WAITING;
      }
      if (!stopped) timer = window.setTimeout(load, wait);
    };
    void load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
    // Also asks at once when the game starts, for the newest cards.
  }, [url, waiting, started, accept, sendReport]);

  const toggleMark = (id: number, number: number) =>
    update(({ marks }) => {
      const mine = marks[id] ?? [];
      return {
        marks: {
          ...marks,
          [id]: mine.includes(number)
            ? mine.filter((mark) => mark !== number)
            : [...mine, number],
        },
      };
    });

  return { cards, gone, disqualified, marks, reports, toggleMark, sendReport };
}
