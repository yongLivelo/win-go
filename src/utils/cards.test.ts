import assert from "node:assert/strict";
import test from "node:test";
import {
  addPlayers,
  cardLabel,
  generateCards,
  isPlayerCards,
  verifyCard,
  winningCards,
} from "./cards.ts";

const pattern = (marks: Record<string, boolean[]>) => marks;

const emptyPattern = {
  B: [false, false, false, false, false],
  I: [false, false, false, false, false],
  N: [false, false, false, false, false],
  G: [false, false, false, false, false],
  O: [false, false, false, false, false],
};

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
  const cards = addPlayers(printed, joined);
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
  assert.equal(addPlayers(cards, joined), cards);
});
