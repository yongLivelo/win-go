/** Every keyboard shortcut; the listener and the help list both read this. */
export const shortcuts = [
  { id: "call", key: " ", label: "Space", text: "Call a ball" },
  { id: "auto", key: "a", label: "A", text: "Start or stop auto-calling" },
  { id: "bingo", key: "b", label: "B", text: "BINGO! check" },
  { id: "controls", key: "m", label: "M", text: "Open or close controls" },
  { id: "close", key: "escape", label: "Esc", text: "Close controls" },
  { id: "longer", key: "arrowup", label: "↑", text: "Longer auto pause" },
  { id: "shorter", key: "arrowdown", label: "↓", text: "Shorter auto pause" },
  { id: "fullscreen", key: "f", label: "F", text: "Fullscreen on or off" },
  { id: "reset", key: "r", label: "R", text: "Reset the balls" },
  { id: "help", key: "?", label: "?", text: "Show this list" },
] as const;

export type ShortcutId = (typeof shortcuts)[number]["id"];

type KeyPress = Pick<
  KeyboardEvent,
  "key" | "repeat" | "ctrlKey" | "altKey" | "metaKey" | "defaultPrevented"
>;

/**
 * What a key press does on the game screen. "swallow" does nothing but still
 * stops the browser, so Space never scrolls or presses the focused button.
 */
export const shortcutFor = (
  event: KeyPress,
  context: {
    gameShown: boolean;
    typing: boolean;
    dialogOpen: boolean;
    onPatternSquare: boolean;
    disabled: Partial<Record<ShortcutId, boolean>>;
  },
): ShortcutId | "swallow" | null => {
  if (!context.gameShown || context.typing || context.dialogOpen) return null;
  if (event.ctrlKey || event.altKey || event.metaKey) return null;
  // Already used by a focused control, such as the slider.
  if (event.defaultPrevented) return null;

  const key = event.key.toLowerCase();
  const id = shortcuts.find((shortcut) => shortcut.key === key)?.id;
  if (!id) return null;
  if (id === "call" && context.onPatternSquare) return null;
  return event.repeat || context.disabled[id] ? "swallow" : id;
};
