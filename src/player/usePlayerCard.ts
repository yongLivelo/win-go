import { useCallback, useEffect, useState } from "react";
import useLocalStorage from "@/hooks/useLocalStorage";
import { ask } from "./ask";
import { isReportStatus, type ReportStatus } from "@/utils/reports";
import type { PlayerCard } from "@/utils/cards";
import { isBallList, isRound, type Snapshot } from "@/utils/snapshot";

const ASK_WAITING = 2000;
const ASK_IDLE = 15_000;

type Saved = { round: number; marks: number[]; report: ReportStatus | null };

const clean = (round: number): Saved => ({ round, marks: [], report: null });

const isSaved = (value: unknown) => {
  const saved = value as Saved | null;
  return (
    isRound(saved?.round) &&
    isBallList(saved?.marks) &&
    (saved?.report === null || isReportStatus(saved?.report))
  );
};

/** The card of this phone. The marks are kept only here, also after a refresh. */
export default function usePlayerCard(token: string, { round }: Snapshot) {
  const url = `card/${encodeURIComponent(token)}`;
  const [card, setCard] = useState<PlayerCard | null>(null);
  const [gone, setGone] = useState(false);
  const [saved, setSaved] = useLocalStorage<Saved>(
    `win-go-card-${token}`,
    clean(round),
    isSaved,
  );
  // A new game starts with a clean card.
  const { marks, report } = saved.round === round ? saved : clean(round);

  const update = useCallback(
    (change: (now: Saved) => Partial<Saved>) =>
      setSaved((last) => {
        const now = last.round === round ? last : clean(round);
        return { ...now, ...change(now) };
      }),
    [round, setSaved],
  );

  const sendReport = useCallback(async () => {
    const { body } = await ask(`${url}/bingo?round=${round}`, "POST");
    if (!body) throw new Error("The report was refused");
    update(() => ({ report: body.report }));
  }, [url, round, update]);

  const waiting = report === "waiting";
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
        setCard({ id: body.id, name: body.name, grid: body.grid });
        if (body.report) update(() => ({ report: body.report }));
        // The server was restarted and forgot the report, so send it again.
        else if (waiting) await sendReport();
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
  }, [url, waiting, update, sendReport]);

  const toggleMark = (number: number) =>
    update(({ marks }) => ({
      marks: marks.includes(number)
        ? marks.filter((mark) => mark !== number)
        : [...marks, number],
    }));

  return { card, gone, marks, report, toggleMark, sendReport };
}
