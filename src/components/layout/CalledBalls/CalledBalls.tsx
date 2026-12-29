import Current from "./components/Current";
import Recent from "./components/Recent";
import CalledCount from "./components/CalledCount";
import DrawShow from "./components/DrawShow";

export default function CalledBalls() {
  return (
    <div className="relative flex h-full items-center gap-4 lg:[container-type:size]">
      <Current />
      <DrawShow />
      <div className="flex min-w-0 flex-1 flex-col gap-2 lg:gap-[5cqh]">
        <CalledCount />
        <Recent />
      </div>
    </div>
  );
}
