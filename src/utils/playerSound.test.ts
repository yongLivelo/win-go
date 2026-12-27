import assert from "node:assert/strict";
import test from "node:test";
import { soundFor } from "./playerSound.ts";

const game = (calledBalls: number[], celebrating = false) => ({
  calledBalls,
  celebrating: celebrating ? [] : null,
});

test("phones play only news", () => {
  assert.equal(soundFor(null, game([1, 2])), null);
  assert.equal(soundFor(game([1]), game([1])), null);
  assert.equal(soundFor(game([]), game([7])), 7);
  assert.equal(soundFor(game([1]), game([1, 2, 3])), 3);
  assert.equal(soundFor(game([1]), game([1], true)), "bingo");
  assert.equal(soundFor(game([1], true), game([1])), "stop");
  assert.equal(soundFor(game([1, 2]), game([])), "stop");
});
