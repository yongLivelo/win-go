import { cn } from "@/lib/utils";
import { renderBall } from "@/utils/renderBall";

export default function BingoBall({
  ballNumber,
  className,
  faceClassName,
}: {
  ballNumber?: number;
  className?: string;
  faceClassName?: string;
}) {
  const ballLetter = ballNumber && renderBall(ballNumber);

  return (
    <div data-letter={ballLetter} className={cn("ball", className)}>
      <div className={cn("ball-face pt-[4%] text-[42cqw]", faceClassName)}>
        {ballLetter ? (
          <>
            <span>{ballLetter}</span>
            <span>{ballNumber}</span>
          </>
        ) : (
          "?"
        )}
      </div>
    </div>
  );
}
