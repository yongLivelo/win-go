import { useBoard } from "@/BoardContext";

export default function CalledCount() {
  const { calledBalls } = useBoard();

  return (
    <div className="flex items-baseline gap-2">
      <span className="font-number text-6xl leading-none text-title lg:text-[min(19cqw,32cqh)] lg:leading-[0.8]">
        {calledBalls.length}
      </span>
      <span className="font-bold lg:text-[max(0.9rem,4.5cqw)]">
        {calledBalls.length === 1 ? "call" : "calls"}
      </span>
    </div>
  );
}
