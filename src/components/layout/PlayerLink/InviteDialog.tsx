import { useState } from "react";
import JoinedPlayers from "./JoinedPlayers";
import LinkDialog from "./LinkDialog";
import useEventLink from "./useEventLink";

/** One link for all players. Each types a name and gets an own card. */
export default function InviteDialog({ onClose }: { onClose: () => void }) {
  const { failed, link, isPublic } = useEventLink();
  const [note, setNote] = useState("");

  return (
    <LinkDialog
      title="Invite players"
      link={link && `${link}#join`}
      failed={failed}
      hint={
        isPublic
          ? "Everybody uses this same link. They type their name and get a card on their phone, from any network."
          : "Everybody uses this same link. They type their name and get a card on their phone. Works only on the same Wi-Fi as this PC."
      }
      note={note}
      setNote={setNote}
      closeLabel="Done"
      onClose={onClose}
    >
      <JoinedPlayers />
    </LinkDialog>
  );
}
