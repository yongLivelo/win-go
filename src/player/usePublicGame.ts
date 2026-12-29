import { useEffect, useState } from "react";
import { isSnapshot, type Snapshot } from "@/utils/snapshot";

// The TV window on the organizer's PC keeps up with the sound of that PC.
const POLL = location.hostname === "localhost" ? 250 : 1000;
/** The next ball comes out any moment, and its number is said at once. */
const POLL_SHAKING = 300;
const POLL_HIDDEN = 15_000;
const MAX_WAIT = 10_000;

export type Connection = "ok" | "lost" | "wrong-link";

/** Asks the server for the game about every second and keeps the last answer. */
export default function usePublicGame() {
  const [game, setGame] = useState<Snapshot | null>(null);
  const [connection, setConnection] = useState<Connection>("ok");

  useEffect(() => {
    let timer = 0;
    let failures = 0;
    let version = "";
    let shaking = false;
    let asking = false;
    let stopped = false;

    const ask = async () => {
      if (asking) return;
      asking = true;
      clearTimeout(timer);
      const abort = new AbortController();
      const limit = setTimeout(() => abort.abort(), 8000);
      try {
        // The browser sends the ETag and hides the 304.
        const response = await fetch("state", {
          cache: "no-cache",
          signal: abort.signal,
        });
        if (response.status === 404) {
          failures = 4;
          if (!stopped) setConnection("wrong-link");
        } else {
          if (!response.ok) throw new Error(`Status ${response.status}`);
          const { version: newVersion, ...snapshot } = await response.json();
          if (!isSnapshot(snapshot)) throw new Error("Unknown answer");
          if (stopped) return;
          failures = 0;
          shaking = snapshot.shaking;
          setConnection("ok");
          if (newVersion !== version) {
            version = newVersion;
            setGame(snapshot);
          }
        }
      } catch {
        failures++;
        // One lost request is normal on a phone.
        if (failures > 1 && !stopped) setConnection("lost");
      } finally {
        clearTimeout(limit);
        asking = false;
      }
      if (stopped) return;
      // Random waits, so 300 phones do not all come back at the same moment.
      const wait = failures
        ? Math.min(MAX_WAIT, POLL * 2 ** (failures - 1)) *
          (0.5 + Math.random() / 2)
        : (shaking ? Math.min(POLL, POLL_SHAKING) : POLL) *
          (0.9 + Math.random() / 5);
      timer = window.setTimeout(ask, document.hidden ? POLL_HIDDEN : wait);
    };

    const askNow = () => {
      if (!document.hidden) void ask();
    };
    void ask();
    document.addEventListener("visibilitychange", askNow);
    window.addEventListener("online", askNow);
    window.addEventListener("pageshow", askNow);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", askNow);
      window.removeEventListener("online", askNow);
      window.removeEventListener("pageshow", askNow);
    };
  }, []);

  return { game, connection };
}
