import { useBoard } from "@/BoardContext";
import BingoBall from "./BingoBall";

export default function Current() {
  const { calledBalls } = useBoard();
  const lastCalledBall = calledBalls[calledBalls.length - 1];

  return (
    <BingoBall
      key={lastCalledBall}
      ballNumber={lastCalledBall}
      className="size-[var(--ball,8rem)] animate-[ball-in_600ms_ease-out] lg:size-[min(96cqh,58cqw)]"
      faceClassName="animate-[face-roll_600ms_ease-out] flex-col text-[43cqw] [&>span:first-child]:text-[0.5em]"
    />
  );
}
