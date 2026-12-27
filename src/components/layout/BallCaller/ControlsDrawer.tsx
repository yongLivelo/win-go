import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Slides over the right edge. Not modal: the game goes on while it is open. */
export default function ControlsDrawer({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const drawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (open) drawerRef.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <aside
      ref={drawerRef}
      id="game-controls"
      aria-label="Game controls"
      tabIndex={-1}
      // React 18 has no inert prop, only the plain attribute.
      {...(open ? {} : { inert: "" })}
      className={cn(
        "fixed bottom-0 right-0 top-[--header] z-30 flex w-80 max-w-[90vw] flex-col gap-3 overflow-y-auto overscroll-contain border-l-2 border-accent/60 bg-panel p-4 transition-transform duration-200 ease-out focus:outline-none [&>*]:shrink-0",
        open ? "shadow-2xl" : "translate-x-full",
      )}
    >
      <div className="-mt-1 flex items-center justify-between">
        <h2 className="font-title text-xl text-title">Game controls</h2>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Close controls"
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      {children}
    </aside>
  );
}
