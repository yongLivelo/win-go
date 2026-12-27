import type { ReactNode } from "react";

export default function Message({
  title,
  text,
  ball = "?",
  children,
}: {
  title: string;
  text: string;
  ball?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="ball mb-4 size-32 lg:size-56">
        <div className="ball-face pt-[4%] text-[42cqw]">{ball}</div>
      </div>
      <h2 className="max-w-full text-balance font-title text-3xl text-title [overflow-wrap:anywhere] lg:text-6xl">
        {title}
      </h2>
      {children}
      <p className="text-balance text-lg text-ink/80 lg:text-3xl">{text}</p>
    </main>
  );
}
