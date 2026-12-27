import { useState } from "react";
import { RefreshCw, Tv } from "lucide-react";
import { useAppContext } from "@/AppContext";
import { Button } from "@/components/ui/button";
import { renewLink } from "@/utils/playerLink";
import LinkDialog from "./LinkDialog";
import useEventLink from "./useEventLink";

/** The link for the TV and for everybody who only watches. */
export default function PlayerLinkDialog({
  inControl,
  onClose,
}: {
  /** False when another browser controls the players' screens. */
  inControl: boolean;
  onClose: () => void;
}) {
  const { cardMode } = useAppContext();
  const { event, failed, load, link, isPublic } = useEventLink();
  const [note, setNote] = useState("");

  const openTv = () => {
    // This PC's own address, so the TV works even without Wi-Fi or internet.
    // Phones cannot use that one, so the TV also gets the link for its QR code.
    const invite = link ? `#tv=${encodeURIComponent(`${link}#join`)}` : "";
    window.open(
      `http://localhost:${event!.playerPort}/${event!.code}/${invite}`,
      "_blank",
      "popup,noopener,width=1280,height=720",
    );
    setNote("Drag the new window to the TV, click it, then press F11.");
  };

  const renew = async () => {
    const ok = confirm(
      "Make a new link? The old display link, invite link and QR codes stop working at once, also for players who have the page open and for the TV window. Players keep their card when they open the new invite link.",
    );
    if (!ok) return;
    await load(renewLink());
    setNote("This is the new link. Send it again and reopen the TV window.");
  };

  return (
    <LinkDialog
      title="Display link"
      link={link}
      failed={failed}
      hint={
        isPublic
          ? "Shows who has joined, then the board and the pattern. Anyone with this link can watch, from any network."
          : "Shows who has joined, then the board and the pattern. Works only for phones on the same Wi-Fi as this PC. For everyone else, set the public address on the Dashboard."
      }
      note={note}
      setNote={setNote}
      closeLabel="Done"
      onClose={onClose}
    >
      <Button variant="secondary" onClick={openTv}>
        <Tv /> Open the TV window
      </Button>
      <Button variant="ghost" onClick={renew} disabled={!inControl}>
        <RefreshCw /> Make a new link
      </Button>
      {cardMode === "app" && (
        <p className="text-sm text-ink/80">
          Players who want a card on their phone need the other link: Dashboard,
          then <strong>Invite players</strong>.
        </p>
      )}
    </LinkDialog>
  );
}
