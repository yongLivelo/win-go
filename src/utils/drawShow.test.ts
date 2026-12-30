import assert from "node:assert/strict";
import test from "node:test";
import { startShow } from "./drawShow.ts";

test("the balls are painted only with colors that older phones know", () => {
  const colors: string[] = [];
  const gradient = {
    addColorStop: (_at: number, color: string) => colors.push(color),
  };
  // Takes every drawing call and ignores it, except for the gradients.
  const context = new Proxy(
    { createRadialGradient: () => gradient },
    { get: (own, key) => Reflect.get(own, key) ?? (() => {}), set: () => true },
  );
  const canvas = { getContext: () => context };
  Object.assign(globalThis, {
    document: {
      documentElement: {},
      querySelector: () => ({}),
      createElement: () => ({ ...canvas }),
    },
    getComputedStyle: () => ({ getPropertyValue: () => "255 84 76" }),
    requestAnimationFrame: () => 0,
  });

  startShow(canvas as never, {} as never, [1, 75], () => {});
  assert.ok(colors.length > 0);
  for (const color of colors) {
    // An unknown color throws, and that would leave the page blank.
    assert.match(color, /^(#[0-9a-f]+|rgb\(\d+ \d+ \d+ \/ [\d.]+\))$/);
  }
});
