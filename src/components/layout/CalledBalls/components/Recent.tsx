import { useBoard } from "@/BoardContext";
import BingoBall from "./BingoBall";

export default function Recent() {
  const { calledBalls } = useBoard();
  const recentFiveBalls = calledBalls.slice(-6, -1).reverse();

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
