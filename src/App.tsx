import { useRef, useState } from "react";
import { useAppContext } from "@/AppContext";
import Header, { type TabId } from "@/components/layout/Header";
import Pattern from "@/components/layout/Pattern";
import Monitor from "@/components/layout/Monitor";
import GameNews from "@/components/layout/GameNews";
import Backdrop from "@/components/layout/Backdrop";
import BallCaller from "@/components/layout/BallCaller";
import CalledBalls from "@/components/layout/CalledBalls";
import ControlNotice from "@/components/layout/ControlNotice";
import Dashboard from "@/components/layout/Dashboard";
import PlayerLinkDialog from "@/components/layout/PlayerLink";
import { usePublished } from "@/PublisherContext";

export default function App() {
  const { live, prize } = useAppContext();
  const [tab, setTab] = useState<TabId>("dashboard");
  const [linkOpen, setLinkOpen] = useState(false);
  const { state, takeOver, close } = usePublished();
  const inControl = state === "ok" || state === "unreachable";
  const [controlsOpen, setControlsOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="isolate flex min-h-dvh flex-col lg:h-dvh">
      <Backdrop />
      <Header
        tab={tab}
        setTab={setTab}
        controlsOpen={controlsOpen}
        setControlsOpen={setControlsOpen}
        menuRef={menuRef}
      />
      {!inControl && (
        <ControlNotice
          drawerOpen={tab === "game" && controlsOpen}
          lost={state === "lost"}
          onTakeOver={takeOver}
        />
      )}

      {/* Stays mounted on the Dashboard tab, so auto-calling goes on. */}
      {live && (
        <div
          role="tabpanel"
          id="tabpanel-game"
          aria-labelledby="tab-game"
          hidden={tab !== "game"}
          className={
            tab === "game" ? "flex min-h-0 flex-1 flex-col lg:px-3" : "hidden"
          }
        >
          {/* First, so Tab goes from the menu button straight into the drawer. */}
          <BallCaller
            shown={tab === "game"}
            controlsOpen={controlsOpen}
            setControlsOpen={setControlsOpen}
            menuRef={menuRef}
            openLink={() => setLinkOpen(true)}
            published={state !== "unreachable"}
            onCelebrated={() => setTab("dashboard")}
          />
          <GameNews prize={prize.trim()} close={close} />
          <div className="grid min-h-0 flex-1 gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_28vw] lg:grid-rows-[minmax(0,1.5fr)_minmax(0,1fr)] lg:px-0 lg:pb-0">
            <div className="min-h-0 lg:row-span-2">
              <Monitor />
            </div>
            <Pattern />
            <div className="order-first min-h-0 lg:order-none">
              <CalledBalls />
            </div>
          </div>
        </div>
      )}

      {tab === "dashboard" && (
        <div
          role="tabpanel"
          id="tabpanel-dashboard"
          aria-labelledby="tab-dashboard"
          className="flex min-h-0 flex-1 flex-col"
        >
          <Dashboard
            onGame={() => setTab("game")}
            openLink={() => setLinkOpen(true)}
          />
        </div>
      )}
      {linkOpen && (
        <PlayerLinkDialog
          inControl={inControl}
          onClose={() => setLinkOpen(false)}
        />
      )}
    </div>
  );
}
