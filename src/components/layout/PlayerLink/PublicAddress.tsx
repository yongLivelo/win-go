import { useState } from "react";
import { useAppContext } from "@/AppContext";
import { Button } from "@/components/ui/button";
import { cleanAddress, detectAddress } from "@/utils/playerLink";

export default function PublicAddress() {
  const { publicAddress, setPublicAddress } = useAppContext();
  const [note, setNote] = useState("");
  const wrong = publicAddress.trim() !== "" && !cleanAddress(publicAddress);

  const detect = async () => {
    setNote("Asking Tailscale...");
    try {
      const address = await detectAddress();
      if (address) setPublicAddress(address);
      setNote(
        address
          ? "Found and filled in."
          : "No Tailscale Funnel to the player page is on. The README shows the command.",
      );
    } catch {
      setNote("The player server does not answer. Start it: npm run party");
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-bold">Public address (optional)</span>
          <input
            value={publicAddress}
            onChange={(event) => setPublicAddress(event.target.value)}
            placeholder="https://my-pc.example.ts.net:8443"
            spellCheck={false}
            aria-invalid={wrong}
            aria-describedby="public-address-note"
            className="field w-full"
          />
        </label>
        <Button variant="secondary" onClick={detect}>
          Detect
        </Button>
      </div>
      <p id="public-address-note" role="status" className="text-sm text-ink/80">
        {wrong
          ? "This is not a web address, so the link uses the Wi-Fi address."
          : note ||
            "Empty: the link works only on the same Wi-Fi. See the README for going public."}
      </p>
    </div>
  );
}
