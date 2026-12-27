import assert from "node:assert/strict";
import test from "node:test";
import {
  cardLabel,
  closestCard,
  countClose,
  dealCards,
  generateCards,
  isPlayerCards,
  MAX_CARDS,
  pickCards,
  playersIn,
  verifyCard,
  winningCards,
} from "./cards.ts";
import { demoBalls, demoCard } from "./demoGame.ts";
import type { Pattern } from "./letters.ts";
import { emptyPattern, presets } from "./patterns.ts";

const pattern = (marks: Pattern) => marks;
const anyLine = presets[0].pattern;

const card = {
  id: 1,
  name: "Ana",
  // columns B,I,N,G,O rows 0-4
  grid: [
    [1, 2, 3, 4, 5],
    [16, 17, 18, 19, 20],
    [31, 32, 0, 34, 35], // center free
    [46, 47, 48, 49, 50],
    [61, 62, 63, 64, 65],
  ],
};

test("generateCards creates unique valid cards in range", () => {
  const cards = generateCards(200, 1);
  assert.equal(cards.length, 200);
  assert.equal(cards[0].id, 1);
  assert.equal(cards[199].id, 200);
  const sigs = new Set(cards.map((c) => JSON.stringify(c.grid)));
  assert.equal(sigs.size, 200);
  for (const c of cards) {
    assert.equal(c.grid.length, 5);
    for (let col = 0; col < 5; col++) {
      assert.equal(c.grid[col].length, 5);
      const nums = c.grid[col];
      const min = col * 15 + 1;
      const max = col * 15 + 15;
      for (let row = 0; row < 5; row++) {
        if (col === 2 && row === 2) {
          assert.equal(nums[row], 0);
        } else {
          assert.ok(nums[row] >= min && nums[row] <= max, String(nums[row]));
        }
      }
      const real = nums.filter((n) => n !== 0);
      assert.equal(new Set(real).size, real.length);
    }
  }
});

test("generateCards continues numbering and avoids existing cards", () => {
  const first = generateCards(5, 1);
  const more = generateCards(5, 6, first);
  assert.deepEqual(
    more.map((c) => c.id),
    [6, 7, 8, 9, 10],
  );
  const sigs = new Set([...first, ...more].map((c) => JSON.stringify(c.grid)));
  assert.equal(sigs.size, 10);
});

test("isPlayerCards validates shape", () => {
  const cards = generateCards(2, 1);
  assert.equal(isPlayerCards(cards), true);
  assert.equal(isPlayerCards([]), true);
  assert.equal(isPlayerCards(null), false);
  assert.equal(isPlayerCards([{ id: 1, name: "x", grid: [[1]] }]), false);
  const bad = structuredClone(cards);
  bad[0].grid[2][2] = 31; // center must be free
  assert.equal(isPlayerCards(bad), false);
  const dup = structuredClone(cards);
  dup[1].id = 1;
  assert.equal(isPlayerCards(dup), false);
});

test("verifyCard wins when all marked pattern squares are called (free counts)", () => {
  const p = pattern({
    ...emptyPattern,
    B: [true, false, false, false, false], // needs 1
    N: [false, false, true, false, false], // free center
    O: [false, false, false, false, true], // needs 65
  });
  // 65 called at call 2 (index 1), 1 called at call 5 (index 4) => completes at call 5 ball 1
  const res = verifyCard(card, p, [10, 65, 20, 30, 1, 40]);
  assert.equal(res.status, "won");
  if (res.status === "won") {
    assert.equal(res.callNumber, 5);
    assert.equal(res.ball, 1);
  }
});

test("verifyCard reports missing numbers when not complete", () => {
  const p = pattern({ ...emptyPattern, B: [true, true, false, false, false] });
  const res = verifyCard(card, p, [1]);
  assert.equal(res.status, "not-won");
  if (res.status === "not-won") {
    assert.deepEqual(res.missing, [2]);
  }
});

test("empty pattern never wins", () => {
  const res = verifyCard(card, emptyPattern, [1, 2, 3]);
  assert.equal(res.status, "no-pattern");
});

test("free-only pattern does not report a bogus win", () => {
  const p = pattern({ ...emptyPattern, N: [false, false, true, false, false] });
  const res = verifyCard(card, p, [31, 32, 34, 35]);
  assert.equal(res.status, "no-pattern");
});

test("winningCards returns completed cards earliest first", () => {
  const p = pattern({ ...emptyPattern, B: [true, false, false, false, false] });
  const a = { ...card, id: 1, grid: card.grid.map((c) => [...c]) };
  const b = { ...card, id: 2, grid: card.grid.map((c) => [...c]) };
  b.grid[0][0] = 10;
  // a needs 1 (call 3), b needs 10 (call 1)
  const res = winningCards([a, b], p, [10, 5, 1]);
  assert.deepEqual(
    res.map((r) => r.card.id),
    [2, 1],
  );
  assert.equal(res[0].callNumber, 1);
  assert.equal(res[1].callNumber, 3);
});

test("cardLabel formats number and name", () => {
  assert.equal(cardLabel({ ...card, name: "Ana" }), "Card No. 001 (Ana)");
  assert.equal(cardLabel({ ...card, id: 12, name: "" }), "Card No. 012");
});

test("everybody who joined gets one card, also when told twice", () => {
  const printed = generateCards(2, 4);
  const joined = [
    { token: "a".repeat(32), name: "Ana" },
    { token: "b".repeat(32), name: "Ben" },
  ];
  const cards = dealCards(printed, joined, 1);
  assert.deepEqual(
    cards.map(({ id, name }) => [id, name]),
    [
      [4, ""],
      [5, ""],
      [6, "Ana"],
      [7, "Ben"],
    ],
  );
  assert.ok(isPlayerCards(cards));
  assert.equal(dealCards(cards, joined, 1), cards);
});

test("any line: each of the 12 lines wins, and one number less does not", () => {
  const lines = [
    ...[
      [1, 16, 31, 46, 61],
      [2, 17, 32, 47, 62],
      [3, 18, 48, 63], // through FREE
      [4, 19, 34, 49, 64],
      [5, 20, 35, 50, 65],
    ],
    ...[
      [1, 2, 3, 4, 5],
      [16, 17, 18, 19, 20],
      [31, 32, 34, 35], // through FREE
      [46, 47, 48, 49, 50],
      [61, 62, 63, 64, 65],
    ],
    [1, 17, 49, 65], // through FREE
    [5, 19, 47, 61], // through FREE
  ];
  for (const line of lines) {
    const won = verifyCard(card, anyLine, line);
    assert.equal(won.status, "won", String(line));
    if (won.status === "won") {
      assert.equal(won.callNumber, line.length);
      assert.equal(won.ball, line.at(-1));
    }
    for (const left of line) {
      const rest = line.filter((number) => number !== left);
      const result = verifyCard(card, anyLine, rest);
      assert.equal(result.status, "not-won", String(rest));
      if (result.status === "not-won") {
        assert.equal(result.missing.length, 1, String(rest));
      }
    }
  }
  assert.equal(verifyCard(card, anyLine, []).status, "not-won");
});

test("wins agree with a simple second checker, call by call", () => {
  const cards = generateCards(40, 1);
  const balls = Array.from({ length: 75 }, (_, i) => i + 1);
  for (const one of cards) {
    balls.sort(() => Math.random() - 0.5);
    const { grid } = one;
    const turned = grid.map((_, row) => grid.map((column) => column[row]));
    const slopes = [grid.map((c, i) => c[i]), grid.map((c, i) => c[4 - i])];
    const corners = [[grid[0][0], grid[0][4], grid[4][0], grid[4][4]]];
    const ways: Record<string, number[][]> = {
      "Any line": [...grid, ...turned, ...slopes],
      "Four corners": corners,
      X: [slopes.flat()],
      "Full card": [grid.flat()],
    };
    for (const { name, pattern: preset } of presets) {
      const full = (calls: number) =>
        ways[name].some((way) =>
          way.every((n) => n === 0 || balls.slice(0, calls).includes(n)),
        );
      let first = 1;
      while (!full(first)) first++;
      for (let calls = 0; calls <= 75; calls++) {
        const result = verifyCard(one, preset, balls.slice(0, calls));
        assert.equal(result.status, calls >= first ? "won" : "not-won", name);
        if (result.status === "won") assert.equal(result.callNumber, first);
      }
    }
  }
});

test("players get the same number of cards, and printed cards stay", () => {
  const [ana, ben] = ["a", "b"].map((letter) => ({
    token: letter.repeat(32),
    name: letter,
  }));
  const printed = generateCards(1, 1);
  const two = dealCards(printed, [ana, ben], 2);
  assert.deepEqual(
    playersIn(two).map(({ name, ids }) => [name, ids]),
    [
      ["a", [2, 3]],
      ["b", [4, 5]],
    ],
  );
  assert.ok(isPlayerCards(two));
  const three = dealCards(two, playersIn(two), 3);
  assert.deepEqual(
    playersIn(three).map(({ ids }) => ids),
    [
      [2, 3, 6],
      [4, 5, 7],
    ],
  );
  const one = dealCards(three, playersIn(three), 1);
  assert.deepEqual(one, [two[0], two[1], two[3]]);
});

test("with little room everybody still gets a first card", () => {
  const players = ["a", "b", "c"].map((letter) => ({
    token: letter.repeat(32),
    name: letter,
  }));
  const cards = dealCards(generateCards(MAX_CARDS - 4, 1), players, 4);
  assert.equal(cards.length, MAX_CARDS);
  assert.deepEqual(
    playersIn(cards).map(({ ids }) => ids.length),
    [2, 1, 1],
  );
});

test("the count of close players has no double players and never drops", () => {
  const token = "a".repeat(32);
  const cards = [
    { ...generateCards(1, 1)[0], token },
    { ...generateCards(1, 2)[0], token },
    ...generateCards(30, 3),
  ];
  const balls = Array.from({ length: 75 }, (_, i) => i + 1);
  balls.sort(() => Math.random() - 0.5);
  for (const { pattern: preset } of presets) {
    let last = 0;
    for (let calls = 0; calls <= 75; calls++) {
      const now = countClose(cards, preset, balls.slice(0, calls));
      assert.ok(now >= last);
      last = now;
    }
    assert.equal(last, 31);
  }
  assert.equal(countClose(cards, emptyPattern, balls), 0);
});

test("closestCard finds the winner, or the card with the fewest missing", () => {
  const other = { ...generateCards(1, 2)[0], id: 2 };
  other.grid = card.grid.map((column) => column.map((n) => n && n + 5));
  assert.equal(closestCard([other, card], anyLine, [1, 2, 3]).id, 1);
  assert.equal(closestCard([card, other], anyLine, [6, 7, 8, 9, 10]).id, 2);
});

test("pickCards reads a list like the pages in a print window", () => {
  const cards = generateCards(12, 1).filter(({ id }) => id !== 4);
  const pick = (list: string) => pickCards(cards, list).map(({ id }) => id);
  const all = cards.map(({ id }) => id);

  for (const list of ["", "  ", ",", "1-500"]) {
    assert.deepEqual(pick(list), all, list);
  }
  assert.deepEqual(pick("2"), [2]);
  assert.deepEqual(pick("3 - 5, 8"), [3, 5, 8]);
  assert.deepEqual(pick("8;003 2–3,8"), [2, 3, 8]);
  for (const list of ["4", "0", "13-20", "5-3", "1-", "-3", "1-2-3", "Ana"]) {
    assert.deepEqual(pick(list), [], list);
  }
});

test("the demo shows a real win on its last ball, as its text says", () => {
  assert.ok(isPlayerCards([demoCard]));
  const early = verifyCard(demoCard, anyLine, demoBalls.slice(0, -1));
  assert.equal(early.status, "not-won");
  const result = verifyCard(demoCard, anyLine, demoBalls);
  assert.ok(result.status === "won");
  assert.deepEqual([result.callNumber, result.ball], [7, 41]);
});
