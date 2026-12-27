import { useState } from "react";
import { useAppContext } from "@/AppContext";
import JoinedPlayers from "./JoinedPlayers";
import LinkDialog from "./LinkDialog";
import useEventLink from "./useEventLink";

/** One link for all players. Each types a name and gets an own card. */
export default function InviteDialog({ onClose }: { onClose: () => void }) {
  const { live, joinOpen, calledBalls } = useAppContext();
  const { failed, link, isPublic } = useEventLink();
  const [note, setNote] = useState("");

  return (
    <LinkDialog
      title="Invite players"
      link={link && `${link}#join`}
      failed={failed}
      hint={
        isPublic
          ? "Everybody uses this same link. They type their name and play on their phone, from any network."
          : "Everybody uses this same link. They type their name and play on their phone. Works only on the same Wi-Fi as this PC."
      }
      note={note}
      setNote={setNote}
      closeLabel="Done"
      onClose={onClose}
    >
      {live && (!joinOpen || calledBalls.length > 0) && (
        <p className="rounded-md border border-accent/60 p-3 font-bold">
          {calledBalls.length
            ? "Joining is closed until the next game."
            : "Joining is closed. On the Game screen, press Let more players join."}
        </p>
      )}
      <JoinedPlayers />
    </LinkDialog>
  );
}
