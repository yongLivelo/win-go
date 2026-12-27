import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppContext } from "@/AppContext";
import useInterval from "@/hooks/useInterval";
import { later } from "@/utils/timeout";
import { session, takeControl } from "@/utils/session";
import { MAX_TITLE, type Snapshot } from "@/utils/snapshot";

const RESEND = 2000;

/** "refused": another window was first. "lost": another window took over. */
export type PublishState = "ok" | "unreachable" | "refused" | "lost";

/**
 * Sends the public part of the game to the server on every change, and again
 * every 2 seconds, to keep control and in case the server was restarted.
 * Without control it is silent, so it never takes the players' screens by itself.
 */
export default function usePublisher() {
  const { title, theme, bingoCard, calledBalls, live, celebrating, effects } =
    useAppContext();
  const [state, setState] = useState<PublishState>("ok");
  const hadControl = useRef(false);
  const silent = useRef(false);
  const sending = useRef(false);
  const waiting = useRef(false);

  const snapshot = useMemo(
    () =>
      JSON.stringify({
        started: live,
        title: title.slice(0, MAX_TITLE),
        theme,
        pattern: bingoCard,
        calledBalls: live ? calledBalls : [],
        celebrating: live && celebrating,
        effects,
      } satisfies Snapshot),
    [title, theme, bingoCard, calledBalls, live, celebrating, effects],
  );
  const latest = useRef(snapshot);

  // One request at a time, so an old snapshot never arrives after a new one.
  const send = useCallback(async () => {
    if (silent.current) return;
    if (sending.current) {
      waiting.current = true;
      return;
    }
    sending.current = true;
    do {
      waiting.current = false;
      const abort = new AbortController();
      const cancel = later(() => abort.abort(), 3000);
      try {
        const response = await fetch("api/snapshot", {
          method: "POST",
          headers: { "X-Session": session },
          body: latest.current,
          signal: abort.signal,
        });
        if (response.status === 409) {
          silent.current = true;
          setState(hadControl.current ? "lost" : "refused");
        } else {
          if (response.ok) hadControl.current = true;
          setState(response.ok ? "ok" : "unreachable");
        }
      } catch {
        setState("unreachable");
      }
      cancel();
    } while (waiting.current && !silent.current);
    sending.current = false;
  }, []);

  useEffect(() => {
    latest.current = snapshot;
    void send();
  }, [snapshot, send]);
  useInterval(send, RESEND, true);

  const takeOver = async () => {
    const taken = await takeControl();
    if (taken) {
      silent.current = false;
      await send();
    }
    return taken;
  };

  return { state, takeOver };
}
