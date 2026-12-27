import { useEffect, useState } from "react";

/** The QR code of a link as an image address, or "" without one. */
export default function useQr(link: string | null) {
  const [qr, setQr] = useState("");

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

  return qr;
}
