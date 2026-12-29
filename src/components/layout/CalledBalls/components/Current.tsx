import { useBoard } from "@/BoardContext";
import { cn } from "@/lib/utils";
import BingoBall from "./BingoBall";

export default function Current() {
  const { calledBalls, shaking } = useBoard();
  // Without motion there is no cage, and a "?" keeps the next number secret.
  const ball = shaking ? undefined : calledBalls[calledBalls.length - 1];

  return (
    // The box stays the same, so the cage knows where the ball will be.
    <div className="size-[var(--ball,8rem)] shrink-0 lg:size-[min(96cqh,58cqw)]">
      <BingoBall
        key={ball}
        ballNumber={ball}
        className={cn(
          "size-full",
          ball && "animate-[ball-in_600ms_ease-out]",
          shaking && "motion-safe:invisible",
        )}
        faceClassName={cn(
          "flex-col text-[43cqw] [&>span:first-child]:text-[0.5em]",
          ball && "animate-[face-roll_600ms_ease-out]",
        )}
      />
    </div>
  );
}
