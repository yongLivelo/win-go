import { useBoard } from "@/BoardContext";
import BingoBall from "./BingoBall";

export default function Recent() {
  const { calledBalls, shaking } = useBoard();
  // The cage takes the place of the big ball, so that one joins the others.
  const recentFiveBalls = (shaking ? calledBalls : calledBalls.slice(0, -1))
    .slice(-5)
    .reverse();

  return (
    <div
      className="flex flex-wrap gap-1.5 lg:gap-[1cqw]"
      role="group"
      aria-label="Recent balls"
    >
      {recentFiveBalls.map((number) => (
        <BingoBall
          ballNumber={number}
          key={number}
          className="size-9 lg:size-[min(11cqw,22cqh)]"
        />
      ))}
    </div>
  );
}
