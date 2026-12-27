import { useRef, type RefObject } from "react";
import { Menu } from "lucide-react";
import { useAppContext } from "@/AppContext";
import Demo from "@/components/layout/Demo";
import { Button } from "@/components/ui/button";
import useReports from "@/hooks/useReports";
import { cn } from "@/lib/utils";
import { MAX_TITLE } from "@/utils/snapshot";

const tabs = [
  { id: "dashboard", label: "Dashboard" },
  { id: "game", label: "Game" },
] as const;

export type TabId = (typeof tabs)[number]["id"];

export default function Header({
  tab,
  setTab,
  controlsOpen,
  setControlsOpen,
  menuRef,
}: {
  tab: TabId;
  setTab: (tab: TabId) => void;
  controlsOpen: boolean;
  setControlsOpen: (open: boolean) => void;
  menuRef: RefObject<HTMLButtonElement>;
}) {
  const { title, setTitle, live } = useAppContext();
  const reports = useReports().filter(
    ({ status }) => status === "waiting",
  ).length;
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    dashboard: null,
    game: null,
  });

  const onTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (live && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      e.preventDefault();
      const next = tab === "game" ? "dashboard" : "game";
      setTab(next);
      tabRefs.current[next]?.focus();
    }
  };

  return (
    <header className="sticky top-0 z-20 grid h-[--header] shrink-0 grid-cols-2 items-center border-b border-accent/50 bg-page px-3 lg:grid-cols-[1fr_minmax(0,3fr)_1fr] lg:px-4">
      <div role="tablist" aria-label="Views" className="flex h-full">
        {tabs.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`tabpanel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onKeyDown={onTabKeyDown}
            disabled={t.id === "game" && !live}
            title={
              t.id === "game" && !live ? "Start the game first" : undefined
            }
            onClick={() => setTab(t.id)}
            className={cn(
              "min-h-11 border-b-4 border-transparent px-3 pt-1 font-bold text-ink/75 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-50 xl:px-4",
              tab === t.id && "border-accent text-ink",
            )}
          >
            {t.label}
            {t.id === "game" && tab !== "game" && reports > 0 && (
              <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-sm text-accent-ink">
                {reports}
                <span className="sr-only"> BINGO! reports</span>
              </span>
            )}
          </button>
        ))}
      </div>
      <input
        value={title}
        maxLength={MAX_TITLE}
        onChange={(event) => setTitle(event.target.value)}
        // Leaves the field, so the shortcut keys work again.
        onKeyDown={(event) =>
          event.key === "Enter" && event.currentTarget.blur()
        }
        aria-label="Event title"
        placeholder="Type your event title"
        className="order-last col-span-2 h-11 w-full min-w-0 text-ellipsis rounded-md bg-transparent text-center font-title text-2xl text-title placeholder:text-title/75 hover:bg-cell/50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink lg:order-none lg:col-span-1 lg:h-4/5 lg:text-[clamp(1.6rem,4.4vh,3rem)]"
      />
      {tab === "game" ? (
        <Button
          ref={menuRef}
          size="icon"
          variant="ghost"
          className="justify-self-end [&_svg]:size-6"
          aria-label="Game controls"
          title="Game controls (M)"
          aria-expanded={controlsOpen}
          aria-controls="game-controls"
          onClick={() => setControlsOpen(!controlsOpen)}
        >
          <Menu />
        </Button>
      ) : (
        <Demo />
      )}
    </header>
  );
}
