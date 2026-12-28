import { execFile } from "node:child_process";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import {
  createServer,
  type IncomingMessage,
  type RequestListener,
  type ServerResponse,
} from "node:http";
import { networkInterfaces } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { isSnapshot, type Snapshot } from "../src/utils/snapshot.ts";
import type { CardDesk } from "./cardDesk.ts";

/** A name of 40 letters is far smaller, also with accents or emoji. */
const MAX_JOIN = 1024;

/** What the organizer's browser can send, and how large it may be. */
const LIMITS: Record<string, number> = {
  "/api/snapshot": 16 * 1024,
  "/api/cards": 256 * 1024,
  "/api/reports": 1024,
};

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
};

type StaticFile = { type: string; body: Buffer; gzip?: Buffer };
export type Files = Map<string, StaticFile>;

/** Read once at the start, so no request ever touches the disk. */
const readFiles = (dist: string, names: Iterable<string>): Files =>
  new Map(
    Array.from(names, (name) => {
      const body = readFileSync(path.join(dist, name));
      const type = TYPES[path.extname(name)] ?? "application/octet-stream";
      const gzip = /^(text|image)/.test(type) ? gzipSync(body) : undefined;
      return [name, { type, body, gzip }];
    }),
  );

export const organizerFiles = (dist: string) =>
  readFiles(
    dist,
    readdirSync(dist, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) =>
        path
          .relative(dist, path.join(entry.parentPath, entry.name))
          .replaceAll(path.sep, "/"),
      )
      .filter((name) => !name.startsWith(".")),
  );

type Chunk = {
  file: string;
  css?: string[];
  assets?: string[];
  imports?: string[];
  dynamicImports?: string[];
};

/** Only what player.html itself needs, followed through the build manifest. */
export const playerFiles = (dist: string) => {
  const manifest: Record<string, Chunk> = JSON.parse(
    readFileSync(path.join(dist, ".vite/manifest.json"), "utf8"),
  );
  const names = new Set(["player.html"]);
  const seen = new Set<string>();
  const add = (key: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    const {
      file,
      css = [],
      assets = [],
      imports = [],
      dynamicImports = [],
    } = manifest[key];
    for (const name of [file, ...css, ...assets]) names.add(name);
    [...imports, ...dynamicImports].forEach(add);
  };
  add("player.html");
  return readFiles(dist, names);
};

/** The secret part of the player link. It is kept in a file across restarts. */
export const createEventCode = (file: string) => {
  let code = "";
  const renew = () => {
    const next = randomBytes(16).toString("hex");
    writeFileSync(file, next, { mode: 0o600 });
    code = next;
  };
  try {
    code = readFileSync(file, "utf8").trim();
  } catch {
    // First start: made below.
  }
  if (!/^[0-9a-f]{32}$/.test(code)) renew();

  const digest = (text: string) => createHash("sha256").update(text).digest();
  return {
    get: () => code,
    renew,
    matches: (guess: string) => timingSafeEqual(digest(guess), digest(code)),
  };
};
type EventCode = ReturnType<typeof createEventCode>;

/** The last snapshot from the organizer, only in memory. */
export const createState = () => {
  let json = "";
  let etag = "";
  let current: Snapshot | null = null;
  return {
    get: () => ({ json, etag }),
    snapshot: () => current,
    set: (snapshot: unknown) => {
      if (!isSnapshot(snapshot)) return false;
      const version = createHash("sha256")
        .update(JSON.stringify(snapshot))
        .digest("hex")
        .slice(0, 16);
      json = JSON.stringify({ version, ...snapshot });
      etag = `"${version}"`;
      current = snapshot;
      return true;
    },
  };
};
type State = ReturnType<typeof createState>;

const CONTROL_LIMIT = 10_000;

/**
 * Only one organizer window decides what players see. It keeps control while it
 * sends; when it is silent for 10 seconds, the next one that sends gets it.
 */
export const createControl = (now = () => performance.now()) => {
  let owner = "";
  let seen = 0;
  const takeOver = (session: string) => {
    owner = session;
    seen = now();
  };
  return {
    takeOver,
    claim: (session: string) => {
      if (owner && owner !== session && now() - seen < CONTROL_LIMIT) {
        return false;
      }
      takeOver(session);
      return true;
    },
  };
};

const send = (
  res: ServerResponse,
  status: number,
  body: string | Buffer = "",
  headers: Record<string, string> = {},
) => {
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
    ...(status === 304 ? {} : { "Content-Length": Buffer.byteLength(body) }),
  });
  res.end(body);
};
const notFound = (res: ServerResponse) => send(res, 404, "Not found\n");
const sendJson = (res: ServerResponse, value: unknown) =>
  send(res, 200, JSON.stringify(value), { "Content-Type": "application/json" });

const sendFile = (
  req: IncomingMessage,
  res: ServerResponse,
  name: string,
  { type, body, gzip }: StaticFile,
) => {
  const headers = {
    "Content-Type": type,
    // Built files have a hash in their name; the pages do not.
    "Cache-Control": name.startsWith("assets/")
      ? "private, max-age=31536000, immutable"
      : "no-cache",
  };
  // Browsers ask for a part of a video when somebody skips in it.
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
  if (range && !gzip) {
    const start = Number(range[1]);
    const end = Math.min(Number(range[2] || Infinity), body.length - 1);
    return start > end
      ? send(res, 416, "", { "Content-Range": `bytes */${body.length}` })
      : send(res, 206, body.subarray(start, end + 1), {
          ...headers,
          "Content-Range": `bytes ${start}-${end}/${body.length}`,
        });
  }

  const zipped =
    gzip && /\bgzip\b/.test(String(req.headers["accept-encoding"]));
  send(res, 200, zipped ? gzip : body, {
    ...headers,
    ...(gzip ? { Vary: "Accept-Encoding" } : { "Accept-Ranges": "bytes" }),
    ...(zipped && { "Content-Encoding": "gzip" }),
  });
};

const secure = (res: ServerResponse, policy: string) => {
  res.setHeader(
    "Content-Security-Policy",
    `${policy}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  // The link holds the code, so it must not travel to other sites.
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
};

const makeServer = (listener: RequestListener) => {
  const server = createServer(listener);
  // Slow or stuck clients must not pile up.
  server.headersTimeout = 10_000;
  server.requestTimeout = 10_000;
  return server;
};

const CARD = /^card\/([0-9a-f]{32})(?:\/(bingo|join))?$/;

/**
 * The public side. Tunnels end here, so it trusts nobody. Players only read,
 * except for two things they can send: their name to join, and that their own
 * card has BINGO!.
 */
export const createPlayerServer = ({
  files,
  code,
  state,
  desk,
}: {
  files: Files;
  code: EventCode;
  state: State;
  desk: CardDesk;
}) =>
  makeServer((req, res) => {
    secure(
      res,
      "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; img-src data:; media-src 'self'",
    );
    const [url, query] = req.url!.split("?");
    const [, guess, ...rest] = url.split("/");
    const name = rest.join("/") || "player.html";
    const [, token, action] = CARD.exec(name) ?? [];
    const reading = req.method === "GET" || req.method === "HEAD";
    if (!reading && !(req.method === "POST" && action)) {
      return send(res, 405, "Method not allowed\n", {
        Allow: "GET, HEAD",
        Connection: "close",
      });
    }
    if (!code.matches(guess ?? "")) return notFound(res);
    if (!rest.length) {
      return send(res, 301, "", { Location: `/${code.get()}/` });
    }

    if (token) {
      const game = state.snapshot();
      // The server was just restarted: the organizer's browser sends all again.
      if (!game || !desk.ready()) return send(res, 503, "Not ready\n");
      if (action && reading) return notFound(res);
      if (action === "join") {
        readBody(req, MAX_JOIN).then(
          (text) => {
            if (text === null) {
              return send(res, 413, "Too large\n", { Connection: "close" });
            }
            // Later than that, players could try cards until one wins.
            const open = game.joinOpen && !game.calledBalls.length;
            if (!open && !desk.isWaiting(token) && !desk.find(token)) {
              return send(res, 403, "Not now\n");
            }
            const name = desk.join(token, text);
            return typeof name === "string"
              ? sendJson(res, { name })
              : send(res, name, "Not possible\n");
          },
          () => res.destroy(),
        );
        return;
      }
      if (desk.isWaiting(token)) return send(res, 503, "Not ready\n");
      if (!desk.find(token)) return notFound(res);
      if (action === "bingo") {
        const asked = new URLSearchParams(query);
        const round = asked.get("round");
        if (round !== String(game.round) || !game.calledBalls.length) {
          return send(res, 409, "Not this game\n");
        }
        const id = Number(asked.get("card"));
        if (!desk.report(token, id, game.calledBalls.length)) {
          return notFound(res);
        }
      }
      desk.markOpened(token);
      return sendJson(res, desk.find(token));
    }
    if (name === "state") {
      const { json, etag } = state.get();
      // Just restarted: players keep their board until the organizer re-sends.
      if (!json) return send(res, 503, "Not ready\n");
      const headers = { ETag: etag, "Cache-Control": "private, no-cache" };
      const known = req.headers["if-none-match"]?.replace(/^W\//, "") === etag;
      return known
        ? send(res, 304, "", headers)
        : send(res, 200, json, {
            ...headers,
            "Content-Type": "application/json",
          });
    }
    const file = files.get(name);
    return file ? sendFile(req, res, name, file) : notFound(res);
  });

const readBody = async (req: IncomingMessage, limit: number) => {
  if (Number(req.headers["content-length"]) > limit) return null;
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > limit) return null;
    parts.push(part);
  }
  return Buffer.concat(parts).toString("utf8");
};

const VIRTUAL =
  /^(docker|br-|veth|virbr|tailscale|tun|wg|vethernet|virtualbox|vmware)/i;

/** Wi-Fi and cable addresses, without the virtual ones of Docker, VPNs etc. */
export const lanAddresses = () =>
  Object.entries(networkInterfaces())
    .filter(([name]) => !VIRTUAL.test(name))
    .flatMap(([, addresses]) => addresses ?? [])
    .filter(({ family, internal }) => family === "IPv4" && !internal)
    .map(({ address }) => address)
    // Windows gives these to adapters that are not connected.
    .filter((address) => !address.startsWith("169.254."));

type ServeConfig = {
  Web?: Record<string, { Handlers?: Record<string, { Proxy?: string }> }>;
  AllowFunnel?: Record<string, boolean>;
  Foreground?: Record<string, ServeConfig>;
};

/** The public address of a running Funnel that points at the player port. */
export const funnelAddress = (
  config: ServeConfig,
  playerPort: number,
): string | null => {
  for (const [host, { Handlers }] of Object.entries(config.Web ?? {})) {
    const target = Handlers?.["/"]?.Proxy;
    if (
      config.AllowFunnel?.[host] &&
      target &&
      URL.canParse(target) &&
      new URL(target).port === String(playerPort)
    ) {
      return `https://${host.replace(/:443$/, "")}`;
    }
  }
  for (const session of Object.values(config.Foreground ?? {})) {
    const address = funnelAddress(session, playerPort);
    if (address) return address;
  }
  return null;
};

/** Only asks Tailscale for its status; it never changes a setting. */
const detectFunnel = (playerPort: number) =>
  new Promise<string | null>((resolve) => {
    execFile(
      "tailscale",
      ["funnel", "status", "--json"],
      { timeout: 4000, windowsHide: true },
      (error, stdout) => {
        try {
          resolve(error ? null : funnelAddress(JSON.parse(stdout), playerPort));
        } catch {
          resolve(null);
        }
      },
    );
  });

/** The organizer's side: listen on 127.0.0.1 only. */
export const createOrganizerServer = ({
  files,
  code,
  state,
  desk,
  port,
  playerPort,
}: {
  files: Files;
  code: EventCode;
  state: State;
  desk: CardDesk;
  port: number;
  playerPort: number;
}) => {
  const host = `localhost:${port}`;
  const control = createControl();
  const event = () => ({
    code: code.get(),
    playerPort,
    lan: lanAddresses(),
  });

  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    secure(
      res,
      "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; worker-src blob:",
    );
    const url = req.url!.split("?")[0];
    const reading = req.method === "GET" || req.method === "HEAD";

    // The browser saves the cards per address, so there must be only one.
    if (reading && url === "/" && req.headers.host === `127.0.0.1:${port}`) {
      return send(res, 302, "", { Location: `http://${host}/` });
    }
    // Stops other websites that make their own name point to this PC.
    if (req.headers.host !== host) return send(res, 403, "Forbidden\n");

    if (reading) {
      if (url === "/api/event") return sendJson(res, event());
      if (url === "/api/public-address") {
        return sendJson(res, { address: await detectFunnel(playerPort) });
      }
      const name = url.slice(1) || "index.html";
      const file = files.get(name);
      return file ? sendFile(req, res, name, file) : notFound(res);
    }

    if (req.method !== "POST") {
      return send(res, 405, "Method not allowed\n", { Connection: "close" });
    }
    // Browsers always send Origin with a POST, so other sites are refused.
    if (req.headers.origin !== `http://${host}`) {
      return send(res, 403, "Forbidden\n", { Connection: "close" });
    }
    const session = String(req.headers["x-session"]);
    if (!/^[0-9a-f]{32}$/.test(session)) return send(res, 400, "No session\n");
    if (url === "/api/take-over") {
      control.takeOver(session);
      return send(res, 204);
    }
    if (!control.claim(session)) {
      return send(res, 409, "Another window is in control\n", {
        Connection: "close",
      });
    }
    if (url === "/api/new-link") {
      code.renew();
      return sendJson(res, event());
    }
    const limit = LIMITS[url];
    if (!limit) return notFound(res);

    const body = await readBody(req, limit);
    if (body === null) {
      return send(res, 413, "Too large\n", { Connection: "close" });
    }
    const bad = () => send(res, 400, "Bad data\n");
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch {
      return bad();
    }
    if (url === "/api/cards") {
      const cards = desk.setCards(data);
      return cards ? sendJson(res, cards) : bad();
    }
    if (url === "/api/reports") {
      return desk.decide(data) ? send(res, 204) : bad();
    }
    if (!state.set(data)) return bad();
    desk.startRound(state.snapshot()!.round);
    return sendJson(res, {
      cards: desk.version(),
      reports: desk.reports(),
      joined: desk.joined(),
      opened: desk.opened(),
    });
  };

  return makeServer((req, res) => {
    handle(req, res).catch((error) => {
      console.error("Organizer request failed:", error.message);
      if (res.headersSent) res.destroy();
      else send(res, 500, "Server error\n", { Connection: "close" });
    });
  });
};
