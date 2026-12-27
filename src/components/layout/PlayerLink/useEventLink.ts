import { useCallback, useEffect, useState } from "react";
import { useAppContext } from "@/AppContext";
import { cleanAddress, loadEvent, type EventInfo } from "@/utils/playerLink";

/** Where phones find the game: the public address, or else on this Wi-Fi. */
export default function useEventLink() {
  const { publicAddress } = useAppContext();
  const [event, setEvent] = useState<EventInfo | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    (request: Promise<EventInfo>) =>
      request.then(
        (loaded) => {
          setEvent(loaded);
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [],
  );
  useEffect(() => void load(loadEvent()), [load]);

  const open = cleanAddress(publicAddress);
  const address =
    open ?? (event?.lan[0] && `http://${event.lan[0]}:${event.playerPort}`);
  return {
    event,
    failed,
    load,
    isPublic: open !== null,
    /** Null while loading, "" when this PC is not on a network. */
    link: event && (address ? `${address}/${event.code}/` : ""),
  };
}
