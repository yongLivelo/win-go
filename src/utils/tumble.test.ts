import assert from "node:assert/strict";
import test from "node:test";
import { makeTumblers, RADIUS, tumble } from "./tumble.ts";

test("the balls stay in the cage, apart and moving while it shakes", () => {
  const balls = makeTumblers(14);
  for (let step = 0; step < 1200; step++) {
    tumble(balls, step / 120, 1 / 120, 1.8);
    for (const [i, { x, y }] of balls.entries()) {
      assert.ok(Math.hypot(x, y) <= 1 - RADIUS + 1e-9, "outside the cage");
      for (const other of balls.slice(i + 1)) {
        const gap = Math.hypot(x - other.x, y - other.y);
        assert.ok(gap > RADIUS, "one ball inside another");
      }
    }
  }
  const speeds = balls.map(({ vx, vy }) => Math.hypot(vx, vy));
  assert.ok(Math.max(...speeds) > 1);
});
