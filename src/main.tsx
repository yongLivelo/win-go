import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "@/App.tsx";
import { AppProvider } from "@/AppContext.tsx";
import Publisher from "@/Publisher.tsx";

const root = createRoot(document.getElementById("root")!);
const start = () =>
  root.render(
    <StrictMode>
      <AppProvider>
        <Publisher>
          <App />
        </Publisher>
      </AppProvider>
    </StrictMode>,
  );

if (navigator.locks) {
  // Two organizer windows would overwrite each other's game, so one waits.
  // The lock also keeps the browser from freezing this window behind the TV's.
  const notice = setTimeout(
    () =>
      root.render(
        <p className="p-6 text-xl">
          Win Go is already open in another window or tab. Use that one, or
          close it to continue here.
        </p>,
      ),
    1000,
  );
  void navigator.locks.request("win-go", () => {
    clearTimeout(notice);
    start();
    return new Promise(() => {});
  });
} else {
  start();
}
