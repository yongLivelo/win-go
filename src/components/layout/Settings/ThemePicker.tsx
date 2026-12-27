import { useId } from "react";
import { useAppContext } from "@/AppContext";
import { cn } from "@/lib/utils";
import { themes } from "@/themes";

export default function ThemePicker({ className }: { className?: string }) {
  const { theme, setTheme } = useAppContext();
  const name = useId();

  return (
    <fieldset>
      <legend className="mb-3 font-bold">Theme</legend>
      <div className={cn("grid grid-cols-2 gap-3", className)}>
        {themes.map(({ id, name: label }) => (
          <label
            key={id}
            data-theme={id}
            className="flex cursor-pointer flex-col gap-3 rounded-lg border-4 border-ink/20 bg-page p-3 text-ink outline-2 outline-offset-2 outline-white has-[:checked]:border-accent has-[:focus-visible]:outline"
          >
            <span className="flex items-center gap-2 font-bold">
              <input
                type="radio"
                name={name}
                className="size-4 accent-[rgb(var(--accent))]"
                checked={theme === id}
                onChange={() => setTheme(id)}
              />
              {label}
            </span>
            <span className="flex h-12 items-center justify-between rounded-md bg-board px-3 font-title text-xl text-title">
              Bingo
              <span className="size-6 rounded bg-accent" />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
