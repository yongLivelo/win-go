import assert from "node:assert/strict";
import test from "node:test";
import { generateCards } from "./cards.ts";
import { presets } from "./patterns.ts";
import { isDecision, judge, MAX_REASON } from "./reports.ts";

test("a claim is right only on the ball that completed the card", () => {
  const [card] = generateCards(1, 1);
  const anyLine = presets[0].pattern;
  const [first, second] = card.grid;
  // The first column is complete on call 5, the second one on call 10.
  const balls = [...first, ...second];
  const verdict = (calls: number) => judge(card, anyLine, balls, calls).verdict;
  assert.equal(verdict(4), "wrong");
  assert.equal(verdict(5), "right");
  assert.equal(verdict(6), "sleeper");
  assert.equal(verdict(10), "sleeper", "a second line does not wake it up");
});

test("only real decisions are taken", () => {
  const reason = "x".repeat(MAX_REASON);
  assert.ok(isDecision({ id: 1, status: "sleeper" }));
  assert.ok(isDecision({ id: 1, status: "disqualified", reason }));
  for (const bad of [
    null,
    { id: 1, status: "waiting" },
    { id: 1, status: "no" },
    { id: 1, status: "disqualified", reason: reason + "x" },
    { id: 1, status: "disqualified", reason: 5 },
  ]) {
    assert.equal(isDecision(bad), false);
  }
});
