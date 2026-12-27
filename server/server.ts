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
import { isSnapshot } from "../src/utils/snapshot.ts";

const MAX_BODY = 8 * 1024;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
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
    const { file, css = [], assets = [], imports = [] } = manifest[key];
    for (const name of [file, ...css, ...assets]) names.add(name);
    imports.forEach(add);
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
  return {
    get: () => ({ json, etag }),
    set: (snapshot: unknown) => {
      if (!isSnapshot(snapshot)) return false;
      const version = createHash("sha256")
        .update(JSON.stringify(snapshot))
        .digest("hex")
        .slice(0, 16);
      json = JSON.stringify({ version, ...snapshot });
      etag = `"${version}"`;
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
  const zipped =
    gzip && /\bgzip\b/.test(String(req.headers["accept-encoding"]));
  send(res, 200, zipped ? gzip : body, {
    "Content-Type": type,
    // Built files have a hash in their name; the pages do not.
    "Cache-Control": name.startsWith("assets/")
      ? "private, max-age=31536000, immutable"
      : "no-cache",
    ...(gzip && { Vary: "Accept-Encoding" }),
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

/** The public side. Tunnels end here, so it trusts nobody and only reads. */
export const createPlayerServer = ({
  files,
  code,
  state,
}: {
  files: Files;
  code: EventCode;
  state: State;
}) =>
  makeServer((req, res) => {
    secure(
      res,
      "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; img-src data:",
    );
    if (req.method !== "GET" && req.method !== "HEAD") {
      return send(res, 405, "Method not allowed\n", {
        Allow: "GET, HEAD",
        Connection: "close",
      });
    }
    const [, guess, ...rest] = req.url!.split("?")[0].split("/");
    if (!code.matches(guess ?? "")) return notFound(res);
    if (!rest.length) {
      return send(res, 301, "", { Location: `/${code.get()}/` });
    }

    const name = rest.join("/") || "player.html";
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

const readBody = async (req: IncomingMessage) => {
  if (Number(req.headers["content-length"]) > MAX_BODY) return null;
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > MAX_BODY) return null;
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
  port,
  playerPort,
}: {
  files: Files;
  code: EventCode;
  state: State;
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
      "default-src 'self'; img-src 'self' data: blob:; media-src blob:; worker-src blob:",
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
    if (url !== "/api/snapshot") return notFound(res);

    const body = await readBody(req);
    if (body === null) {
      return send(res, 413, "Too large\n", { Connection: "close" });
    }
    let snapshot: unknown;
    try {
      snapshot = JSON.parse(body);
    } catch {
      return send(res, 400, "Bad snapshot\n");
    }
    return state.set(snapshot)
      ? send(res, 204)
      : send(res, 400, "Bad snapshot\n");
  };

  return makeServer((req, res) => {
    handle(req, res).catch((error) => {
      console.error("Organizer request failed:", error.message);
      if (res.headersSent) res.destroy();
      else send(res, 500, "Server error\n", { Connection: "close" });
    });
  });
};
