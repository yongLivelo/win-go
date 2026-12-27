import assert from "node:assert/strict";
import test from "node:test";
import { addGame, patternText, readHistory } from "./history.ts";
import { emptyPattern, presets } from "./patterns.ts";

const none = [false, false, false, false, false];
const pattern = {
  B: [true, true, false, false, false],
  I: none,
  N: none,
  G: none,
  O: none,
};
const grid = (b1: number) => [
  [b1, 2, 3, 4, 5],
  [16, 17, 18, 19, 20],
  [31, 32, 0, 34, 35],
  [46, 47, 48, 49, 50],
  [61, 62, 63, 64, 65],
];
const cards = [
  { id: 1, name: " Ana ", grid: grid(1) },
  { id: 2, name: "", grid: grid(9) },
  { id: 3, name: "Luis", grid: grid(15) },
];
const game = {
  prize: "Ham",
  title: "Party",
  date: "2026-12-31",
  pattern,
  cards,
};

test("a finished game keeps its calls and winners, earliest first", () => {
  const [saved] = addGame([], { ...game, calledBalls: [2, 9, 70, 1] });
  assert.equal(saved.calls, 4);
  assert.equal(saved.prize, "Ham");
  assert.deepEqual(saved.winners, [
    { id: 2, name: "", callNumber: 2, ball: 9 },
    { id: 1, name: "Ana", callNumber: 4, ball: 1 },
  ]);
});

test("a game without calls is not saved", () => {
  assert.deepEqual(addGame([], { ...game, calledBalls: [] }), []);
});

test("own cards have no winners, and the newest game is first", () => {
  const first = addGame([], { ...game, calledBalls: [1] });
  const both = addGame(first, { ...game, cards: null, calledBalls: [1, 2] });
  assert.deepEqual(
    both.map(({ calls }) => calls),
    [2, 1],
  );
  assert.equal(both[0].winners, null);
  assert.notEqual(both[0].id, both[1].id);
});

test("saved history survives a reload and drops only broken entries", () => {
  const saved = addGame([], { ...game, calledBalls: [1] });
  const loaded = JSON.parse(JSON.stringify([...saved, null, { id: 5 }]));
  assert.deepEqual(readHistory(loaded), saved);
  assert.deepEqual(readHistory("broken"), []);
});

test("patternText names the usual patterns and lists other squares", () => {
  for (const { name, pattern } of presets) {
    assert.equal(patternText(JSON.parse(JSON.stringify(pattern))), name);
  }
  assert.equal(patternText(emptyPattern), "None");
  assert.equal(patternText(pattern), "B1, B2");
});
