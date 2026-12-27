import type { Server } from "node:http";
import { connect } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCardDesk } from "./cardDesk.ts";
import {
  createEventCode,
  createOrganizerServer,
  createPlayerServer,
  createState,
  lanAddresses,
  organizerFiles,
  playerFiles,
} from "./server.ts";

// The organizer port is the one of `npm run dev`: browsers save per address,
// so cards made there are also here.
const port = Number(process.env.ORGANIZER_PORT ?? 5173);
const playerPort = Number(process.env.PLAYER_PORT ?? 8787);
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, "..", "dist");

const stop = (message: string): never => {
  console.error(`\n${message}\n`);
  process.exit(1);
};

// Command Prompt and Linux shells set a variable in different ways.
const withPort = (name: string, value: number) =>
  process.platform === "win32"
    ? `set ${name}=${value}&& npm run party`
    : `${name}=${value} npm run party`;

const taken = (name: string, busy: number) =>
  stop(
    `Port ${busy} is already used by another program, so Win Go did not start.\n` +
      `Is Win Go (or "npm run dev") already running in another terminal? Close it and try again.\n` +
      `To use another port: ${withPort(name, busy + 1)}` +
      (name === "ORGANIZER_PORT"
        ? "\nCareful: saved cards belong to the port, so on another port they do not show."
        : ""),
  );

const listen = (server: Server, name: string, on: number, host?: string) =>
  new Promise<void>((resolve) => {
    server.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") taken(name, on);
      stop(`Could not open port ${on}: ${error.message}`);
    });
    server.listen(on, host, resolve);
  });

// "npm run dev" may use only the IPv6 localhost, which browsers try first.
const answersOnIpv6 = (on: number) =>
  new Promise<boolean>((resolve) => {
    const socket = connect({ host: "::1", port: on, timeout: 1000 });
    const done = (answer: boolean) => () => {
      socket.destroy();
      resolve(answer);
    };
    socket.on("connect", done(true));
    socket.on("error", done(false));
    socket.on("timeout", done(false));
  });

const code = createEventCode(path.join(here, "event-code.local"));
const state = createState();
const desk = createCardDesk(
  createEventCode(path.join(here, "card-key.local")).get(),
);

if (await answersOnIpv6(port)) taken("ORGANIZER_PORT", port);
await listen(
  createOrganizerServer({
    files: organizerFiles(dist),
    code,
    state,
    desk,
    port,
    playerPort,
  }),
  "ORGANIZER_PORT",
  port,
  "127.0.0.1",
);
await listen(
  createPlayerServer({ files: playerFiles(dist), code, state, desk }),
  "PLAYER_PORT",
  playerPort,
);

const links = lanAddresses().map(
  (address) => `http://${address}:${playerPort}/${code.get()}/`,
);
console.log(`
Win Go is running. Keep this terminal open.

  Dashboard (only on this PC):  http://localhost:${port}
  Display link (same Wi-Fi):    ${links.join("\n                                ") || "this PC is not on a network"}

  To let anyone on the internet open the player page, run in a second terminal:
    tailscale funnel --https=8443 ${playerPort}
  then press Detect next to "Public address" on the dashboard.
  Never use port ${port} there. Ctrl+C in that terminal closes it again.

Press Ctrl+C here to stop Win Go.
`);
