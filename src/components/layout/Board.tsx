import CalledBalls from "@/components/layout/CalledBalls";
import Monitor from "@/components/layout/Monitor";
import Pattern from "@/components/layout/Pattern/Pattern";

/** The board, the pattern and the last ball, as on the TV. */
export default function Board() {
  return (
    <main className="grid min-h-0 flex-1 gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_28vw] lg:grid-rows-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="player-board min-h-0 lg:row-span-2">
        <Monitor />
      </div>
      <Pattern />
      <div className="order-first min-h-0 lg:order-none">
        <CalledBalls />
      </div>
    </main>
  );
}
