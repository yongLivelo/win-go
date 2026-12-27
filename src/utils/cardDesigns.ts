type Letters = [string, string, string, string, string];

/** Colors of the printed cards. Numbers always stay dark on white paper. */
export type CardDesign = {
  id: string;
  name: string;
  /** Border and grid lines. */
  line: string;
  doubleBorder: boolean;
  band: string;
  bandText: string;
  letters: Letters;
  letterText: string;
  free: string;
  freeText: string;
};

const all = (color: string): Letters => [color, color, color, color, color];

export const cardDesigns: CardDesign[] = [
  {
    id: "ink",
    name: "Ink saver (black and white)",
    line: "#111111",
    doubleBorder: false,
    band: "#ffffff",
    bandText: "#111111",
    letters: all("#ffffff"),
    letterText: "#111111",
    free: "#ffffff",
    freeText: "#111111",
  },
  {
    id: "gold",
    name: "New Year Gold",
    line: "#a67c1e",
    doubleBorder: true,
    band: "#1c1710",
    bandText: "#f6d37a",
    letters: all("#eabd54"),
    letterText: "#1c1404",
    free: "#fbeec8",
    freeText: "#5c430c",
  },
  {
    id: "colors",
    name: "Five Colors",
    line: "#3b3566",
    doubleBorder: false,
    band: "#181448",
    bandText: "#ffffff",
    letters: ["#ff544c", "#ffc82e", "#3ecf72", "#48a0ff", "#ba7eff"],
    letterText: "#120c0a",
    free: "#e9e6fb",
    freeText: "#181448",
  },
  {
    id: "red",
    name: "Media Noche",
    line: "#8a1020",
    doubleBorder: true,
    band: "#8a1020",
    bandText: "#fad66e",
    letters: all("#8a1020"),
    letterText: "#fff5e6",
    free: "#fde9b0",
    freeText: "#8a1020",
  },
];
export const isCardDesign = (value: unknown) =>
  cardDesigns.some(({ id }) => id === value);
