import { useEffect, useRef, useState, type ReactNode } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

/** One link, as a QR code to scan and as text to copy. */
export default function LinkDialog({
  title,
  link,
  failed,
  hint,
  note,
  setNote,
  closeLabel,
  onClose,
  children,
}: {
  title: string;
  /** Null while loading, "" when this PC is not on a network. */
  link: string | null;
  failed: boolean;
  hint: string;
  note: string;
  setNote: (note: string) => void;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const [qr, setQr] = useState("");

  useEffect(() => dialogRef.current?.showModal(), []);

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
      await navigator.clipboard.writeText(link!);
      setNote("Link copied.");
    } catch {
      linkRef.current?.select();
      setNote("Press Ctrl+C to copy the selected link.");
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label={title}
      className="dialog max-h-[95vh] max-w-2xl overflow-auto lg:max-w-4xl"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 className="min-w-0 font-title text-3xl text-title [overflow-wrap:anywhere]">
            {title}
          </h2>
          <Button
            autoFocus
            variant="secondary"
            onClick={() => dialogRef.current?.close()}
          >
            {closeLabel}
          </Button>
        </div>
        {failed && (
          <p role="alert" className="rounded-md bg-red-950 p-3 text-red-100">
            The player server does not answer. Start Win Go with{" "}
            <strong>npm run party</strong>, then open this window again. The
            game itself works without it.
          </p>
        )}
        {link !== null && (
          <div className="grid items-center gap-5 sm:grid-cols-[auto_1fr]">
            {qr && (
              <img
                src={qr}
                alt={`QR code: ${title}`}
                className="mx-auto size-60 rounded-lg bg-white lg:size-[min(65vh,26rem)]"
              />
            )}
            <div className="flex min-w-0 flex-col gap-3">
              {link ? (
                <>
                  <p className="text-ink/80">{hint}</p>
                  <input
                    ref={linkRef}
                    readOnly
                    value={link}
                    aria-label={`Link: ${title}`}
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
              {children}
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
