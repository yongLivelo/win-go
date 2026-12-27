import assert from "node:assert/strict";
import test from "node:test";
import { drawBall } from "./drawBall.ts";

test("every enabled ball is drawn once, then none, and again after a reset", () => {
  for (let game = 0; game < 2; game++) {
    const called: number[] = [];
    for (let ball; (ball = drawBall(["B", "O"], called)); ) called.push(ball);
    assert.equal(called.length, 30);
    assert.equal(new Set(called).size, 30);
    assert.ok(called.every((ball) => ball <= 15 || ball >= 61));
  }
});

test("draws nothing without a pattern", () => {
  assert.equal(drawBall([], []), undefined);
});
