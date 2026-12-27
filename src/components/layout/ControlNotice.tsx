import { useState } from "react";
import { MonitorX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Shown when another browser decides what the players see. */
export default function ControlNotice({
  lost,
  drawerOpen,
  onTakeOver,
}: {
  /** True when this window was in control before. */
  lost: boolean;
  /** The controls drawer covers the right side, so the button moves left. */
  drawerOpen: boolean;
  onTakeOver: () => Promise<boolean>;
}) {
  const [failed, setFailed] = useState(false);

  const takeOver = async () => {
    const ok = confirm(
      "Use this window for the players' screens? The TV and the phones will show the game from this window, and the other browser stops updating them.",
    );
    if (ok) setFailed(!(await onTakeOver()));
  };

  return (
    <div
      role="alert"
      className={cn(
        "flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-red-400/70 bg-red-950 px-4 py-2 text-red-100",
        drawerOpen && "sm:pr-[21rem]",
      )}
    >
      <MonitorX className="size-5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 basis-72">
        <strong>
          {lost
            ? "Another browser took over the players' screens."
            : "Another browser is controlling the players' screens."}
        </strong>{" "}
        {failed
          ? "Win Go did not answer. Check that npm run party is running, then try again."
          : "Players do not see the game in this window."}
      </p>
      <Button variant="secondary" onClick={takeOver}>
        Use this one instead
      </Button>
    </div>
  );
}
