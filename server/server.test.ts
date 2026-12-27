import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { request, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after, before } from "node:test";
import {
  createControl,
  createEventCode,
  createOrganizerServer,
  createPlayerServer,
  createState,
  funnelAddress,
  type Files,
} from "./server.ts";

const none = [false, false, false, false, false];
const snapshot = {
  started: true,
  title: "<b>Party</b>",
  theme: "gold",
  pattern: { B: [true, ...none.slice(1)], I: none, N: none, G: none, O: none },
  calledBalls: [1, 75],
  celebrating: false,
  effects: ["confetti"],
};

const page = (body: string) => ({ type: "text/html", body: Buffer.from(body) });
const folder = mkdtempSync(path.join(tmpdir(), "win-go-"));
const codeFile = path.join(folder, "code");
const code = createEventCode(codeFile);
const state = createState();
const playerPages: Files = new Map([["player.html", page("player")]]);
const organizerPages: Files = new Map([["index.html", page("dashboard")]]);
const player = createPlayerServer({ files: playerPages, code, state });
let organizer: Server;
let organizerPort = 0;

const portOf = (server: Server) => (server.address() as AddressInfo).port;
const open = (server: Server, port = 0) =>
  new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));

before(async () => {
  await open(player);
  // The organizer checks its own port in Host, so it must know it beforehand.
  const probe = createPlayerServer({ files: playerPages, code, state });
  await open(probe);
  organizerPort = portOf(probe);
  await new Promise((resolve) => probe.close(resolve));
  organizer = createOrganizerServer({
    files: organizerPages,
    code,
    state,
    port: organizerPort,
    playerPort: portOf(player),
  });
  await open(organizer, organizerPort);
});
after(() => {
  player.close();
  organizer.close();
  rmSync(folder, { recursive: true });
});

type Answer = { status: number; body: string; headers: IncomingHttpHeaders };
/** Sends the path exactly as written; fetch would tidy up "../". */
const ask = (
  server: Server,
  url: string,
  {
    method = "GET",
    headers = {},
    body = "",
  }: { method?: string; headers?: Record<string, string>; body?: string } = {},
) =>
  new Promise<Answer>((resolve, reject) => {
    const req = request(
      {
        host: "127.0.0.1",
        port: portOf(server),
        path: url,
        method,
        headers,
        agent: false,
      },
      (res) => {
        let text = "";
        res.on("data", (part) => (text += part));
        res.on("end", () =>
          resolve({
            status: res.statusCode!,
            body: text,
            headers: res.headers,
          }),
        );
      },
    );
    req.on("error", reject);
    req.end(body);
  });

const ours = () => ({
  Host: `localhost:${organizerPort}`,
  Origin: `http://localhost:${organizerPort}`,
  "X-Session": "a".repeat(32),
});
const post = (value: unknown, headers: Record<string, string> = ours()) =>
  ask(organizer, "/api/snapshot", {
    method: "POST",
    headers,
    body: typeof value === "string" ? value : JSON.stringify(value),
  });

test("before the first snapshot the player gets 503, not an empty game", async () => {
  assert.equal((await ask(player, `/${code.get()}/state`)).status, 503);
});

test("a snapshot reaches the player, then 304 until it changes", async () => {
  assert.equal((await post(snapshot)).status, 204);
  const url = `/${code.get()}/state`;
  const first = await ask(player, url);
  const { version, ...rest } = JSON.parse(first.body);
  assert.deepEqual(rest, snapshot);
  assert.equal(first.headers.etag, `"${version}"`);

  const known = { "If-None-Match": `W/${first.headers.etag}` };
  const again = await ask(player, url, { headers: known });
  assert.equal(again.status, 304);
  assert.equal(again.body, "");

  await post({ ...snapshot, calledBalls: [1, 75, 30] });
  const changed = await ask(player, url, { headers: known });
  assert.deepEqual(JSON.parse(changed.body).calledBalls, [1, 75, 30]);
});

test("private or broken data is refused and the old snapshot stays", async () => {
  await post(snapshot);
  const bad = [
    { ...snapshot, playerCards: [] },
    { ...snapshot, winners: 2 },
    { ...snapshot, pattern: { ...snapshot.pattern, names: none } },
    { ...snapshot, title: "x".repeat(81) },
    { ...snapshot, theme: "nope" },
    { ...snapshot, calledBalls: [0] },
    { ...snapshot, calledBalls: [76] },
    { ...snapshot, calledBalls: [5, 5] },
    { ...snapshot, calledBalls: ["1"] },
    { ...snapshot, celebrating: "Ana" },
    { ...snapshot, effects: ["Ana"] },
    { ...snapshot, effects: ["horns", "horns"] },
    { started: true },
    null,
    "{not json",
  ];
  for (const value of bad) {
    assert.equal((await post(value)).status, 400, JSON.stringify(value));
  }
  const { version, ...rest } = JSON.parse(
    (await ask(player, `/${code.get()}/state`)).body,
  );
  assert.ok(version);
  assert.deepEqual(rest, snapshot);
});

test("a wrong or missing code gets the same plain 404 everywhere", async () => {
  const answers = await Promise.all(
    [
      "/",
      "/state",
      "/player.html",
      "/index.html",
      "/api/event",
      "/api/snapshot",
      "/wrong",
      "/wrong/",
      `/${"0".repeat(32)}/state`,
      `/${code.get().slice(1)}/`,
      `/${code.get()}/index.html`,
      `/${code.get()}/api/event`,
      `/${code.get()}/missing.js`,
    ].map((url) => ask(player, url)),
  );
  for (const { status, body, headers } of answers) {
    assert.equal(status, 404);
    assert.equal(body, "Not found\n");
    assert.deepEqual(
      { ...headers, date: "" },
      { ...answers[0].headers, date: "" },
    );
  }
});

test("no path escapes the list of files", async () => {
  for (const url of [
    `/${code.get()}/../server.ts`,
    `/${code.get()}/../../package.json`,
    `/${code.get()}/%2e%2e/%2e%2e/package.json`,
    `/${code.get()}/..%2f..%2fpackage.json`,
    `/${code.get()}//etc/passwd`,
    `/${code.get()}/constructor`,
  ]) {
    assert.equal((await ask(player, url)).status, 404, url);
  }

  // Also the Windows ways to write a path, plain and encoded.
  const headers = { Host: ours().Host };
  for (const name of [
    "../package.json",
    "..\\package.json",
    "..\\..\\Windows\\win.ini",
    "assets\\..\\..\\package.json",
    "..%5c..%5cpackage.json",
    "..%255c..%255cpackage.json",
    "%2e%2e%5cpackage.json",
    "..%c0%afpackage.json",
    "C:\\Windows\\win.ini",
    "C:/Windows/win.ini",
    "C%3A%5CWindows%5Cwin.ini",
    "\\\\localhost\\C$\\Windows\\win.ini",
    "/C:/Windows/win.ini",
    "player.html::$DATA",
    "index.html::$DATA",
    "player.html.",
    "index.html%00.js",
    "NUL",
  ]) {
    const answers = [
      await ask(player, `/${code.get()}/${name}`),
      await ask(organizer, `/${name}`, { headers }),
    ];
    for (const { status } of answers) assert.equal(status, 404, name);
  }
});

test("the player side only reads", async () => {
  for (const method of ["POST", "PUT", "DELETE", "PATCH", "OPTIONS"]) {
    const answer = await ask(player, `/${code.get()}/state`, { method });
    assert.equal(answer.status, 405, method);
  }
  const head = await ask(player, `/${code.get()}/`, { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(head.body, "");
  assert.equal((await ask(player, `/${code.get()}/`)).body, "player");
});

test("other websites cannot reach the organizer side", async () => {
  const { Host, Origin } = ours();
  const refused: Record<string, string>[] = [
    { Host },
    { Host, Origin: "https://evil.example" },
    { Host, Origin: "null" },
    { Host, Origin: `http://localhost:${portOf(player)}` },
    { Host: `evil.example:${organizerPort}`, Origin },
    { Host: "pc.tailnet.ts.net", Origin: "https://pc.tailnet.ts.net" },
  ];
  for (const headers of refused) {
    assert.equal((await post(snapshot, headers)).status, 403);
  }
  for (const url of ["/", "/api/event"]) {
    const headers = { Host: `evil.example:${organizerPort}` };
    assert.equal((await ask(organizer, url, { headers })).status, 403);
  }
  const headers = { Host };
  assert.equal((await ask(organizer, "/", { headers })).body, "dashboard");
});

test("one organizer keeps control, until it is silent for 10 seconds", () => {
  let time = 0;
  const control = createControl(() => time);
  assert.ok(control.claim("first"));
  time += 9000;
  assert.ok(!control.claim("second"));
  assert.ok(control.claim("first"));
  time += 9999;
  assert.ok(!control.claim("second"));
  time += 1;
  assert.ok(control.claim("second"));
  assert.ok(!control.claim("first"));
  control.takeOver("first");
  assert.ok(!control.claim("second"));
  // A restarted server knows nobody: the window that still sends gets control.
  assert.ok(createControl(() => time).claim("first"));
});

test("a refused window changes nothing until it takes over", async () => {
  const other = { ...ours(), "X-Session": "b".repeat(32) };
  const mine = { ...snapshot, title: "Mine" };
  const theirs = { ...snapshot, title: "Theirs" };
  const shown = async () => (await ask(player, `/${code.get()}/state`)).body;

  assert.equal((await post(mine)).status, 204);
  assert.equal((await post(theirs, other)).status, 409);
  const link = code.get();
  const renew = { method: "POST", headers: other };
  assert.equal((await ask(organizer, "/api/new-link", renew)).status, 409);
  assert.equal(code.get(), link);
  assert.equal(JSON.parse(await shown()).title, "Mine");

  const takeOver = (headers: Record<string, string>) =>
    ask(organizer, "/api/take-over", { method: "POST", headers });
  const evil = { ...other, Origin: "https://evil.example" };
  assert.equal((await takeOver(evil)).status, 403);
  assert.equal((await takeOver(other)).status, 204);
  assert.equal((await post(theirs, other)).status, 204);
  assert.equal((await post(mine)).status, 409);
  assert.equal(JSON.parse(await shown()).title, "Theirs");
  assert.doesNotMatch(await shown(), /aaaa|bbbb|session/i);

  const { Host, Origin } = ours();
  assert.equal((await post(mine, { Host, Origin })).status, 400);
  assert.equal((await takeOver(ours())).status, 204);
});

test("127.0.0.1 leads to the one address where the cards are saved", async () => {
  const answer = await ask(organizer, "/");
  assert.equal(answer.status, 302);
  assert.equal(answer.headers.location, `http://localhost:${organizerPort}/`);
});

test("a too large body is refused", async () => {
  const answer = await post(" ".repeat(9000));
  assert.equal(answer.status, 413);
});

test("the code is kept across restarts until a new link is made", async () => {
  const old = code.get();
  assert.match(old, /^[0-9a-f]{32}$/);
  assert.equal(createEventCode(codeFile).get(), old);

  const url = "/api/new-link";
  const foreign = { ...ours(), Origin: "https://evil.example" };
  await ask(organizer, url, { method: "POST", headers: foreign });
  assert.equal(code.get(), old);

  await ask(organizer, url, { method: "POST", headers: ours() });
  assert.notEqual(code.get(), old);
  assert.equal(createEventCode(codeFile).get(), code.get());
  assert.equal((await ask(player, `/${old}/`)).status, 404);
  assert.equal((await ask(player, `/${code.get()}/`)).status, 200);
});

test("only a Funnel to the player port counts as the public address", () => {
  const web = (host: string, port: number) => ({
    Web: {
      [host]: { Handlers: { "/": { Proxy: `http://127.0.0.1:${port}` } } },
    },
  });
  const funnel = {
    ...web("pc.ts.net:8443", 8787),
    AllowFunnel: { "pc.ts.net:8443": true },
  };
  assert.equal(funnelAddress(funnel, 8787), "https://pc.ts.net:8443");
  assert.equal(
    funnelAddress({ Foreground: { a: funnel } }, 8787),
    "https://pc.ts.net:8443",
  );
  assert.equal(funnelAddress(funnel, 5173), null);
  assert.equal(funnelAddress(web("pc.ts.net:443", 8787), 8787), null);
  assert.equal(funnelAddress({}, 8787), null);
});
