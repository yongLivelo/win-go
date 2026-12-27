import { useEffect, useRef, useState } from "react";
import { Copy, RefreshCw, Tv } from "lucide-react";
import { useAppContext } from "@/AppContext";
import { Button } from "@/components/ui/button";
import {
  cleanAddress,
  loadEvent,
  renewLink,
  type EventInfo,
} from "@/utils/playerLink";

/** The link and QR code for the players. */
export default function PlayerLinkDialog({
  inControl,
  onClose,
}: {
  /** False when another browser controls the players' screens. */
  inControl: boolean;
  onClose: () => void;
}) {
  const { publicAddress } = useAppContext();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const [event, setEvent] = useState<EventInfo | null>(null);
  const [qr, setQr] = useState("");
  const [note, setNote] = useState("");
  const [failed, setFailed] = useState(false);

  const load = (request: Promise<EventInfo>) =>
    request.then(
      (loaded) => {
        setEvent(loaded);
        setFailed(false);
      },
      () => setFailed(true),
    );

  useEffect(() => {
    dialogRef.current?.showModal();
    void load(loadEvent());
  }, []);

  const address =
    cleanAddress(publicAddress) ??
    (event?.lan[0] && `http://${event.lan[0]}:${event.playerPort}`);
  const link = event && address ? `${address}/${event.code}/` : "";

  useEffect(() => {
    if (!link) return setQr("");
    let current = true;
    void import("uqr").then(({ renderSVG }) => {
      const svg = renderSVG(link, { border: 4 });
      if (current) setQr(`data:image/svg+xml,${encodeURIComponent(svg)}`);
    });
    return () => {
      current = false;
    };
  }, [link]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setNote("Link copied.");
    } catch {
      linkRef.current?.select();
      setNote("Press Ctrl+C to copy the selected link.");
    }
  };

  const openTv = () => {
    // This PC's own address, so the TV works even without Wi-Fi or internet.
    window.open(
      `http://localhost:${event!.playerPort}/${event!.code}/`,
      "_blank",
      "popup,noopener,width=1280,height=720",
    );
    setNote("Drag the new window to the TV, click it, then press F11.");
  };

  const renew = async () => {
    const ok = confirm(
      "Make a new link? The old link and QR code stop working at once, also for players who have the page open and for the TV window.",
    );
    if (!ok) return;
    await load(renewLink());
    setNote("This is the new link. Send it again and reopen the TV window.");
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label="Player link"
      className="dialog max-h-[95vh] max-w-2xl overflow-auto"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-title text-3xl text-title">Player link</h2>
          <Button autoFocus onClick={() => dialogRef.current?.close()}>
            Go to the game
          </Button>
        </div>
        {failed && (
          <p role="alert" className="rounded-md bg-red-950 p-3 text-red-100">
            The player server does not answer. Start Win Go with{" "}
            <strong>npm run party</strong>, then open this window again. The
            game itself works without it.
          </p>
        )}
        {event && (
          <div className="grid items-center gap-5 sm:grid-cols-[auto_1fr]">
            {qr && (
              <img
                src={qr}
                alt="QR code of the player link"
                className="mx-auto size-60 rounded-lg bg-white"
              />
            )}
            <div className="flex min-w-0 flex-col gap-3">
              {link ? (
                <>
                  <p className="text-sm text-ink/80">
                    {cleanAddress(publicAddress)
                      ? "Anyone with this link can watch, from any network."
                      : "Works only for phones on the same Wi-Fi as this PC. For everyone else, set the public address on the Dashboard."}
                  </p>
                  <input
                    ref={linkRef}
                    readOnly
                    value={link}
                    aria-label="Player link"
                    onFocus={(focus) => focus.target.select()}
                    className="field w-full text-sm"
                  />
                  <Button onClick={copy}>
                    <Copy /> Copy link
                  </Button>
                </>
              ) : (
                <p>
                  This PC is not on a network, so there is no link for phones.
                  Connect to Wi-Fi and open this window again.
                </p>
              )}
              <Button variant="secondary" onClick={openTv}>
                <Tv /> Open the TV window
              </Button>
              <Button variant="ghost" onClick={renew} disabled={!inControl}>
                <RefreshCw /> Make a new link
              </Button>
            </div>
          </div>
        )}
        <p role="status" className="min-h-5 text-sm font-bold text-title">
          {note}
        </p>
      </div>
    </dialog>
  );
}
