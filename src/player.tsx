import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import PlayerPage from "@/player/PlayerPage";

// A second card opened in the same tab changes only the part after the "#".
window.addEventListener("hashchange", () => location.reload());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PlayerPage />
  </StrictMode>,
);
