import assert from "node:assert/strict";
import test from "node:test";
import { defaultSound, fillSound, isSound } from "./settings.ts";

test("sound settings saved by an older version are kept", () => {
  const old = {
    voice: false,
    voiceVolume: 30,
    shaker: true,
    shakerVolume: 50,
    music: false,
    musicVolume: 10,
  };
  assert.ok(isSound(old));
  assert.deepEqual(fillSound(old), {
    ...old,
    version: 2,
    music: true,
    celebration: true,
    celebrationVolume: 80,
    effects: true,
    effectsVolume: 80,
  });
  assert.equal(fillSound({ ...defaultSound, music: false }).music, false);
  assert.ok(isSound(defaultSound));
  assert.ok(!isSound({ ...old, celebrationVolume: 101 }));
  assert.ok(!isSound(null));
  assert.ok(!isSound("loud"));
});
