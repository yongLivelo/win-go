import assert from "node:assert/strict";
import test from "node:test";
import { musicFor, soundFor } from "./playerSound.ts";

const game = (calledBalls: number[], celebrating = false, shaking = false) => ({
  calledBalls,
  shaking,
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
  const shaking = game([1], false, true);
  assert.equal(soundFor(game([1]), shaking), "shake");
  assert.equal(soundFor(shaking, shaking), null);
  assert.equal(soundFor(shaking, game([1, 2])), 2);
  assert.equal(soundFor(shaking, game([1])), "stop");
});

test("the display plays the music of the moment, unless it is off", () => {
  const music = { playing: 40, celebrating: 80 };
  const now = { started: true, celebrating: null, music };
  assert.equal(musicFor({ ...now, started: false }), null);
  assert.equal(musicFor(now), "playing");
  assert.equal(musicFor({ ...now, celebrating: [] }), "celebrating");
  const noBingo = { ...music, celebrating: 0 };
  assert.equal(
    musicFor({ ...now, celebrating: [], music: noBingo }),
    "playing",
  );
  assert.equal(musicFor({ ...now, music: { ...music, playing: 0 } }), null);
});
