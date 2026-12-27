import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePublished } from "@/PublisherContext";
import { Button } from "@/components/ui/button";
import { cardLabel, type PlayerCard } from "@/utils/cards";
import LinkDialog from "./LinkDialog";
import useEventLink from "./useEventLink";

/** The link of one card. Whoever opens it plays that card on their phone. */
export default function CardLinkDialog({
  cards,
  firstId,
  onClose,
}: {
  cards: PlayerCard[];
  firstId: number;
  onClose: () => void;
}) {
  const { links } = usePublished();
  const { failed, link, isPublic } = useEventLink();
  const [note, setNote] = useState("");
  const [index, setIndex] = useState(() =>
    cards.findIndex(({ id }) => id === firstId),
  );
  const card = cards[index];
  const token = links[card.id];

  const show = (next: number) => {
    setIndex(next);
    setNote("");
  };

  return (
    <LinkDialog
      title={cardLabel(card)}
      // After the "#", so the browser never puts it in an address it sends.
      link={token ? link && `${link}#${token}` : null}
      failed={failed}
      hint={
        isPublic
          ? "The player scans this to play this card on their phone, from any network."
          : "The player scans this to play this card on their phone. Works only on the same Wi-Fi as this PC."
      }
      note={note}
      setNote={setNote}
      closeLabel="Done"
      onClose={onClose}
    >
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="secondary"
          className="px-3"
          disabled={index === 0}
          onClick={() => show(index - 1)}
        >
          <ChevronLeft /> Previous
        </Button>
        <span className="text-sm">
          {index + 1} of {cards.length}
        </span>
        <Button
          variant="secondary"
          className="px-3"
          disabled={index === cards.length - 1}
          onClick={() => show(index + 1)}
        >
          Next <ChevronRight />
        </Button>
      </div>
    </LinkDialog>
  );
}
