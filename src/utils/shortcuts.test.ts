import assert from "node:assert/strict";
import test from "node:test";
import { shortcutFor, shortcuts } from "./shortcuts.ts";

const press = (key: string, more = {}) => ({
  key,
  repeat: false,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  defaultPrevented: false,
  ...more,
});
const game = {
  gameShown: true,
  typing: false,
  dialogOpen: false,
  onPatternSquare: false,
  disabled: {},
};

test("every listed key runs its own shortcut, with Caps Lock too", () => {
  for (const { id, key } of shortcuts) {
    assert.equal(shortcutFor(press(key), game), id);
    assert.equal(shortcutFor(press(key.toUpperCase()), game), id);
  }
  assert.equal(new Set(shortcuts.map(({ key }) => key)).size, shortcuts.length);
  assert.equal(shortcutFor(press("x"), game), null);
});

test("keys are left alone while typing, in a dialog and on the Cards tab", () => {
  for (const { key } of shortcuts) {
    assert.equal(shortcutFor(press(key), { ...game, typing: true }), null);
    assert.equal(shortcutFor(press(key), { ...game, dialogOpen: true }), null);
    assert.equal(shortcutFor(press(key), { ...game, gameShown: false }), null);
  }
});

test("keys are left alone with a modifier or when a control used them", () => {
  for (const used of ["ctrlKey", "altKey", "metaKey", "defaultPrevented"]) {
    assert.equal(shortcutFor(press("r", { [used]: true }), game), null);
  }
});

test("a held key or a disabled action does nothing, not even scroll", () => {
  assert.equal(shortcutFor(press(" ", { repeat: true }), game), "swallow");
  assert.equal(
    shortcutFor(press("r"), { ...game, disabled: { reset: true } }),
    "swallow",
  );
});

test("Space marks a focused pattern square instead of calling", () => {
  const square = { ...game, onPatternSquare: true };
  assert.equal(shortcutFor(press(" "), square), null);
  assert.equal(shortcutFor(press("a"), square), "auto");
});
