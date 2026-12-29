import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { request, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after, before } from "node:test";
import { generateCards } from "../src/utils/cards.ts";
import { presets } from "../src/utils/patterns.ts";
import { isPattern } from "../src/utils/snapshot.ts";
import { createCardDesk } from "./cardDesk.ts";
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
  shaking: false,
  celebrating: null,
  claims: [{ id: 1, name: "Zoe" }],
  effects: ["confetti"],
  music: { playing: 40, celebrating: 80 },
  round: 1,
  joinable: true,
  joinOpen: false,
  lobby: null,
  prize: "Ham",
  close: 2,
};

const page = (body: string) => ({ type: "text/html", body: Buffer.from(body) });
const folder = mkdtempSync(path.join(tmpdir(), "win-go-"));
const codeFile = path.join(folder, "code");
const code = createEventCode(codeFile);
const state = createState();
const desk = createCardDesk("key");
const playerPages: Files = new Map([["player.html", page("player")]]);
const organizerPages: Files = new Map([["index.html", page("dashboard")]]);
const player = createPlayerServer({ files: playerPages, code, state, desk });
let organizer: Server;
let organizerPort = 0;

const portOf = (server: Server) => (server.address() as AddressInfo).port;
const open = (server: Server, port = 0) =>
  new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));

before(async () => {
  await open(player);
  // The organizer checks its own port in Host, so it must know it beforehand.
  const probe = createPlayerServer({ files: playerPages, code, state, desk });
  await open(probe);
  organizerPort = portOf(probe);
  await new Promise((resolve) => probe.close(resolve));
  organizer = createOrganizerServer({
    files: organizerPages,
    code,
    state,
    desk,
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
  assert.equal((await post(snapshot)).status, 200);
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
    { ...snapshot, shaking: 7 },
    { ...snapshot, celebrating: [{ id: 1, name: "Ana", grid: [] }] },
    { ...snapshot, celebrating: Array(21).fill({ id: 1, name: "Ana" }) },
    { ...snapshot, claims: null },
    { ...snapshot, claims: [{ id: 1, name: "Ana", verdict: "wrong" }] },
    { ...snapshot, joinable: 1 },
    { ...snapshot, joinOpen: undefined },
    { ...snapshot, lobby: ["Ana"] },
    { ...snapshot, lobby: { count: 0, names: ["Ana"] } },
    { ...snapshot, lobby: { count: 1, names: [{ name: "Ana", id: 1 }] } },
    { ...snapshot, lobby: { count: 1, names: ["x".repeat(41)] } },
    { ...snapshot, lobby: { count: 61, names: Array(61).fill("Ana") } },
    { ...snapshot, effects: ["Ana"] },
    { ...snapshot, music: { playing: 40 } },
    { ...snapshot, music: { playing: 101, celebrating: 0 } },
    { ...snapshot, music: { playing: 1, celebrating: 1, file: "a.mp3" } },
    { ...snapshot, round: -1 },
    { ...snapshot, round: "1" },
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

test("without a card the player side only reads", async () => {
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

  assert.equal((await post(mine)).status, 200);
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
  assert.equal((await post(theirs, other)).status, 200);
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
  const answer = await post(" ".repeat(17_000));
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

const sendTo = (url: string, value: unknown) =>
  ask(organizer, url, {
    method: "POST",
    headers: ours(),
    body: JSON.stringify(value),
  });
const newCards = (count: number) => generateCards(count, 1);

test("a card opens only with its own link", async () => {
  const cards = newCards(2);
  const openCard = (token: string) =>
    ask(player, `/${code.get()}/card/${token}`);
  const { links } = JSON.parse((await sendTo("/api/cards", cards)).body);
  assert.match(links[1], /^[0-9a-f]{32}$/);
  assert.notEqual(links[1], links[2]);
  assert.deepEqual(JSON.parse((await openCard(links[2])).body), {
    name: "",
    disqualified: null,
    cards: [{ id: 2, grid: cards[1].grid, report: null }],
  });
  assert.equal((await openCard("0".repeat(32))).status, 404);
  // The organizer sees which cards are on a phone, until the card is deleted.
  const opened = async () => JSON.parse((await post(snapshot)).body).opened;
  assert.deepEqual(await opened(), [2]);
  await sendTo("/api/cards", [cards[0]]);
  assert.equal((await openCard(links[2])).status, 404);
  assert.deepEqual(await opened(), []);
  const wrongCode = await ask(player, `/wrong/card/${links[1]}`);
  assert.equal(wrongCode.status, 404);

  for (const bad of [
    [{ ...cards[0], token: "short" }],
    [{ id: 1, grid: [[1]] }],
    [null],
    {},
    newCards(501),
  ]) {
    assert.equal((await sendTo("/api/cards", bad)).status, 400);
  }
  assert.equal((await sendTo("/api/cards", newCards(500))).status, 200);
  // A new card with an old number needs its own link.
  assert.equal((await openCard(links[1])).status, 404);
});

test("players report BINGO! and only the organizer sees and decides", async () => {
  await post(snapshot);
  const { links } = JSON.parse((await sendTo("/api/cards", newCards(3))).body);
  const bingo = (id: number, round = 1, method = "POST", card = id) =>
    ask(
      player,
      `/${code.get()}/card/${links[id]}/bingo?round=${round}&card=${card}`,
      { method },
    );
  const statusOf = ({ body }: Answer) => JSON.parse(body).cards[0].report;
  const reports = async () => JSON.parse((await post(snapshot)).body).reports;

  assert.equal((await bingo(1, 7)).status, 409);
  assert.equal((await bingo(1, 1, "GET")).status, 404);
  assert.equal((await bingo(1, 1, "POST", 2)).status, 404, "not their card");
  const plain = `/${code.get()}/card/${links[1]}`;
  assert.equal((await ask(player, plain, { method: "POST" })).status, 405);
  assert.deepEqual(await reports(), []);

  for (const id of [2, 1, 2]) await bingo(id);
  assert.deepEqual(await reports(), [
    { id: 2, calls: 2, status: "waiting" },
    { id: 1, calls: 2, status: "waiting" },
  ]);
  const shown = (await ask(player, `/${code.get()}/state`)).body;
  assert.doesNotMatch(shown, /report|waiting/);

  const decide = (id: number, status: string) =>
    sendTo("/api/reports", { id, status });
  assert.equal((await decide(2, "accepted")).status, 204);
  assert.equal((await decide(1, "rejected")).status, 204);
  assert.equal((await decide(1, "waiting")).status, 400);
  // Nobody reported this card, for example right after a server restart.
  assert.equal((await decide(99, "accepted")).status, 400);
  assert.equal(statusOf(await ask(player, plain)), "rejected");
  // A rejected player can try again, an accepted one stays accepted.
  assert.equal(statusOf(await bingo(1)), "waiting");
  assert.equal(statusOf(await bingo(2)), "accepted");

  const next = await post({ ...snapshot, round: 2, calledBalls: [] });
  assert.deepEqual(JSON.parse(next.body).reports, []);
  assert.equal((await bingo(1, 2)).status, 409, "no ball was called yet");
  await post(snapshot);
});

test("players join once with a name nobody else has", async () => {
  await sendTo("/api/cards", [{ ...newCards(1)[0], name: "Lola" }]);
  const open = {
    ...snapshot,
    started: false,
    calledBalls: [],
    joinOpen: true,
  };
  const joined = async () => JSON.parse((await post(open)).body).joined;
  await post(open);
  const [ana, ben, cat] = ["a", "b", "c"].map((letter) => letter.repeat(32));
  const join = (token: string, name: string) =>
    ask(player, `/${code.get()}/card/${token}/join`, {
      method: "POST",
      body: name,
    });

  assert.equal(
    JSON.parse((await join(ana, "  Ana \n Cruz ")).body).name,
    "Ana Cruz",
  );
  // Also when the first answer got lost and the phone sends it again.
  assert.equal((await join(ana, "Ana Cruz")).status, 200);
  for (const taken of ["ana  cruz", "ANA CRUZ", "Ana\u200b Cruz", "lola"]) {
    assert.equal((await join(ben, taken)).status, 409, taken);
  }
  for (const bad of ["", "  ", "\u200b", "x".repeat(41)]) {
    assert.equal((await join(ben, bad)).status, 400, bad);
  }
  assert.equal((await join(ben, "x".repeat(2000))).status, 413);
  assert.deepEqual(await joined(), [{ token: ana, name: "Ana Cruz" }]);

  // Waiting for a card, then playing it with the secret of the phone.
  const own = `/${code.get()}/card/${ana}`;
  assert.equal((await ask(player, own)).status, 503);
  const card = { ...generateCards(1, 2)[0], name: "Ana Cruz", token: ana };
  const { links } = JSON.parse((await sendTo("/api/cards", [card])).body);
  assert.equal(links[2], ana);
  assert.deepEqual(await joined(), []);
  assert.equal(JSON.parse((await ask(player, own)).body).name, "Ana Cruz");
  const shown = (await ask(player, `/${code.get()}/state`)).body;
  assert.doesNotMatch(shown, /Ana/);

  // Closed when the organizer says so, and always after the first ball.
  await post({ ...open, started: true, calledBalls: [7] });
  assert.equal((await join(cat, "Cat")).status, 403);
  assert.equal((await join(ana, "Ana Cruz")).status, 200);
  await post({ ...open, started: true, joinOpen: false });
  assert.equal((await join(cat, "Cat")).status, 403);

  // A full TV of the longest names still fits in one snapshot.
  const names = Array(60).fill("ñ字".repeat(20));
  assert.equal(
    (await post({ ...open, lobby: { count: 500, names } })).status,
    200,
  );

  await post(open);
  await sendTo("/api/cards", newCards(500));
  assert.equal((await join(cat, "Cat")).status, 507);
  await post(snapshot);
});

test("a player with two cards reports each one apart", async () => {
  await post(snapshot);
  const token = "d".repeat(32);
  const own = newCards(2).map((card) => ({ ...card, name: "Dina", token }));
  const all = [...own, ...generateCards(1, 3)];
  const { links } = JSON.parse((await sendTo("/api/cards", all)).body);
  assert.deepEqual([links[1], links[2]], [token, token]);
  const url = `/${code.get()}/card/${token}`;
  const statuses = async (from: Promise<Answer>) =>
    JSON.parse((await from).body).cards.map(
      ({ id, report }: { id: number; report: string | null }) => [id, report],
    );
  const bingo = (id: number) =>
    ask(player, `${url}/bingo?round=1&card=${id}`, { method: "POST" });
  const answer = async () => JSON.parse((await post(snapshot)).body);

  assert.deepEqual(await statuses(bingo(2)), [
    [1, null],
    [2, "waiting"],
  ]);
  for (const wrong of ["3", "9", "", "x"]) {
    assert.equal((await bingo(wrong as unknown as number)).status, 404, wrong);
  }
  await bingo(1);
  await sendTo("/api/reports", { id: 1, status: "accepted" });
  assert.deepEqual(await statuses(ask(player, url)), [
    [1, "accepted"],
    [2, "waiting"],
  ]);
  assert.deepEqual(
    (await answer()).reports.map(({ id }: { id: number }) => id),
    [2, 1],
  );
  assert.deepEqual((await answer()).opened, [1, 2]);

  // A card that was taken away takes its report with it.
  await sendTo("/api/cards", [own[0], all[2]]);
  assert.deepEqual(await statuses(ask(player, url)), [[1, "accepted"]]);
  assert.equal((await answer()).reports.length, 1);
  assert.equal(
    (await sendTo("/api/reports", { id: 2, status: "accepted" })).status,
    400,
  );
  // The name is taken, however many cards it has.
  await post({ ...snapshot, calledBalls: [], joinOpen: true });
  const again = await ask(
    player,
    `/${code.get()}/card/${"e".repeat(32)}/join`,
    {
      method: "POST",
      body: "dina",
    },
  );
  assert.equal(again.status, 409);
  await post(snapshot);
});

test("a disqualified player is out with all cards until the next game", async () => {
  await post(snapshot);
  const token = "f".repeat(32);
  const own = newCards(3).map((card) => ({ ...card, name: "Fe", token }));
  await sendTo("/api/cards", own);
  const url = `/${code.get()}/card/${token}`;
  const bingo = (id: number) =>
    ask(player, `${url}/bingo?round=1&card=${id}`, { method: "POST" });
  const seen = async () => {
    const { disqualified, cards } = JSON.parse((await ask(player, url)).body);
    return [
      disqualified,
      ...cards.map(({ report }: { report: string | null }) => report),
    ];
  };
  const decide = (status: string, reason?: string) =>
    sendTo("/api/reports", { id: 1, status, reason });

  await bingo(1);
  await bingo(2);
  await decide("disqualified", "Two false\nBINGO!s");
  await bingo(3);
  const out = "disqualified";
  assert.deepEqual(await seen(), ["Two false BINGO!s", out, out, null]);
  const shown = (await ask(player, `/${code.get()}/state`)).body;
  assert.doesNotMatch(shown, /false BINGO|disqualified/);

  // Rejecting instead takes it back.
  await decide("rejected");
  assert.deepEqual(await seen(), [null, "rejected", "rejected", null]);

  // A sleeper stays out, a disqualification without a reason counts too.
  await decide("sleeper");
  await bingo(1);
  assert.deepEqual(await seen(), [null, "sleeper", "rejected", null]);
  await decide("disqualified");
  assert.deepEqual(await seen(), ["", out, "rejected", null]);
  await post({ ...snapshot, round: 2 });
  assert.deepEqual(await seen(), [null, null, null, null]);
  await post(snapshot);
});

test("only real patterns, prizes and counts reach the players", async () => {
  for (const { name, pattern } of presets) {
    assert.ok(isPattern(pattern), name);
    assert.equal((await post({ ...snapshot, pattern })).status, 200, name);
  }
  const line = presets[0].pattern;
  for (const bad of [
    { pattern: { ...line, anyLine: false } },
    { pattern: { ...line, B: none } },
    { pattern: { ...line, extra: none } },
    { prize: "x".repeat(41) },
    { prize: null },
    { close: -1 },
    { close: "Ana" },
  ]) {
    const { status } = await post({ ...snapshot, ...bad });
    assert.equal(status, 400, JSON.stringify(bad));
  }
  await post(snapshot);
});

test("a video can be sent in parts, so people can skip in it", async () => {
  const body = Buffer.from("0123456789");
  organizerPages.set("assets/a.mp4", { type: "video/mp4", body });
  const get = (range?: string) =>
    ask(organizer, "/assets/a.mp4", {
      headers: { ...ours(), ...(range && { Range: range }) },
    });

  const all = await get();
  assert.deepEqual([all.status, all.body], [200, "0123456789"]);
  assert.equal(all.headers["accept-ranges"], "bytes");
  for (const [range, part, from] of [
    ["bytes=0-", "0123456789", "0-9"],
    ["bytes=2-4", "234", "2-4"],
    ["bytes=8-99", "89", "8-9"],
    ["bytes=0-0", "0", "0-0"],
  ]) {
    const answer = await get(range);
    assert.deepEqual([answer.status, answer.body], [206, part], range);
    assert.equal(answer.headers["content-range"], `bytes ${from}/10`);
    assert.equal(answer.headers["content-type"], "video/mp4");
  }
  assert.equal((await get("bytes=10-")).status, 416);
  assert.equal((await get("bytes=5-2")).status, 416);
  assert.equal((await get("nonsense")).status, 200);
});
