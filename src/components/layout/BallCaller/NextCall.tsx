import { useState } from "react";
import useInterval from "@/hooks/useInterval";

/** Times come from performance.now(), in milliseconds. */
export type LastCall = {
  start: number;
  /** How long the shaker and the voice should take. */
  sounds: number;
  /** When they were over, or null while they still play. */
  end: number | null;
};

/** Counts down to the next auto call and follows every change of the pause. */
export default function NextCall({
  lastCall: { start, sounds, end },
  pause,
}: {
  lastCall: LastCall;
  pause: number;
}) {
  const [now, setNow] = useState(() => performance.now());
  useInterval(() => setNow(performance.now()), 100, true);

  const next = (end ?? Math.max(now, start + sounds)) + pause;
  const left = Math.max(0, next - now);

  return (
    <div role="timer" className="flex min-w-0 flex-1 items-center gap-3">
      <span className="whitespace-nowrap text-lg font-bold tabular-nums text-title">
        Next ball in {Math.ceil(left / 1000)}s
      </span>
      <div className="h-4 min-w-16 max-w-sm flex-1 overflow-hidden rounded-full border border-ink/40 bg-board">
        <div
          className="h-full bg-accent transition-[width] duration-100 ease-linear"
          style={{ width: `${100 * (1 - left / (next - start))}%` }}
        />
      </div>
    </div>
  );
}
