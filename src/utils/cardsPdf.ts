import { jsPDF } from "jspdf";
import type { CardDesign } from "@/utils/cardDesigns";
import { formatCardNumber, type PlayerCard } from "@/utils/cards";
import { LETTERS } from "@/utils/letters";

// A4 in millimeters: 4 equal cards, with room to cut between them.
const MARGIN = 10;
const GAP = 8;
const WIDTH = (210 - 2 * MARGIN - GAP) / 2;
const HEIGHT = (297 - 2 * MARGIN - GAP) / 2;
const PADDING = 3;
const INNER = WIDTH - 2 * PADDING;
const BAND = 13;
const NAME = 9;
const CELL = INNER / 5;
const ROW = (HEIGHT - 2 * PADDING - BAND - NAME - 2) / 6;

const PIXELS = 12; // per millimeter, about 300 dpi

type TextImage = { data: string; width: number };

/** Text as a picture: PDF fonts have no Limelight, emoji or other alphabets. */
const drawText = (
  text: string,
  font: string,
  height: number,
  maxWidth: number,
  color: string,
  background: string,
): TextImage => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  const setFont = (size: number) => {
    context.font = `${size}px ${font}`;
    return context.measureText(text).width;
  };
  let size = height * PIXELS * 0.72;
  const wanted = setFont(size);
  const room = maxWidth * PIXELS;
  if (wanted > room) size *= room / wanted;
  const width = Math.max(1, Math.min(room, Math.ceil(setFont(size))));
  canvas.width = width;
  canvas.height = height * PIXELS;
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  setFont(size); // a new canvas size forgets the font
  context.fillStyle = color;
  context.textBaseline = "middle";
  context.fillText(text, 0, canvas.height * 0.53);
  return { data: canvas.toDataURL("image/png"), width: width / PIXELS };
};

// What the built-in PDF fonts can write.
const isLatin = (text: string) => /^[\x20-\x7e\xa0-\xff]*$/.test(text);

const drawCard = (
  doc: jsPDF,
  card: PlayerCard,
  design: CardDesign,
  title: TextImage,
  x: number,
  y: number,
) => {
  const left = x + PADDING;
  const top = y + PADDING;

  doc.setDrawColor(design.line).setLineWidth(0.7);
  doc.roundedRect(x, y, WIDTH, HEIGHT, 2.5, 2.5, "S");
  if (design.doubleBorder) {
    doc.setLineWidth(0.25);
    doc.roundedRect(x + 1.3, y + 1.3, WIDTH - 2.6, HEIGHT - 2.6, 1.6, 1.6, "S");
  }

  doc.setFillColor(design.band).rect(left, top, INNER, BAND, "F");
  doc.addImage(
    title.data,
    "PNG",
    left + (INNER - title.width) / 2,
    top + 0.5,
    title.width,
    BAND - 1,
    "title",
    "FAST",
  );

  // Name line, also there without a name so it can be written by hand.
  const base = top + BAND + 6.5;
  doc.setTextColor("#111111").setFont("helvetica", "bold").setFontSize(14);
  const number = formatCardNumber(card.id);
  const numberWidth = doc.getTextWidth(number);
  doc.text(number, left + INNER, base, { align: "right" });
  doc.setFont("helvetica", "normal").setFontSize(9);
  doc.text("Name:", left, base);
  const nameLeft = left + doc.getTextWidth("Name: ") + 0.5;
  const nameRoom = left + INNER - numberWidth - 3 - nameLeft;
  doc.setDrawColor("#777777").setLineWidth(0.2);
  doc.line(nameLeft, base + 1.2, nameLeft + nameRoom, base + 1.2);
  const name = card.name.trim();
  if (name && isLatin(name)) {
    doc.setFont("helvetica", "bold").setFontSize(12);
    const width = doc.getTextWidth(name);
    if (width > nameRoom) doc.setFontSize((12 * nameRoom) / width);
    doc.text(name, nameLeft, base);
  } else if (name) {
    const image = drawText(
      name,
      "Barlow, sans-serif",
      5.5,
      nameRoom,
      "#111111",
      "#ffffff",
    );
    doc.addImage(image.data, "PNG", nameLeft, base - 4.6, image.width, 5.5);
  }

  const gridTop = top + BAND + NAME + 2;
  const middle = { align: "center", baseline: "middle" } as const;
  LETTERS.forEach((letter, col) => {
    const cellLeft = left + col * CELL;
    const center = cellLeft + CELL / 2;
    doc.setDrawColor(design.line).setLineWidth(0.35);
    doc.setFillColor(design.letters[col]);
    doc.rect(cellLeft, gridTop, CELL, ROW, "FD");
    doc.setFont("helvetica", "bold").setFontSize(34);
    doc.setTextColor(design.letterText);
    doc.text(letter, center, gridTop + ROW / 2, middle);

    card.grid[col].forEach((value, row) => {
      const cellTop = gridTop + (row + 1) * ROW;
      const free = value === 0;
      doc.setFillColor(free ? design.free : "#ffffff");
      doc.rect(cellLeft, cellTop, CELL, ROW, "FD");
      doc.setFontSize(free ? 14 : 30);
      doc.setTextColor(free ? design.freeText : "#111111");
      doc.text(
        free ? "FREE" : String(value),
        center,
        cellTop + ROW / 2,
        middle,
      );
    });
  });
};

export const makeCardsPdf = async (
  cards: PlayerCard[],
  title: string,
  design: CardDesign,
  print: boolean,
) => {
  await document.fonts.load("40px Limelight");
  await document.fonts.load("500 40px Barlow");
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const image = drawText(
    title.trim() || "Bingo",
    "Limelight, Georgia, serif",
    BAND - 1,
    INNER - 4,
    design.bandText,
    design.band,
  );

  for (const [i, card] of cards.entries()) {
    const place = i % 4;
    if (i && !place) {
      doc.addPage();
      // Lets the page show its progress instead of hanging.
      await new Promise((resolve) => setTimeout(resolve));
    }
    if (!place) {
      doc.setDrawColor("#bbbbbb").setLineWidth(0.15);
      doc.setLineDashPattern([1.5, 1.5], 0);
      doc.line(105, 4, 105, 293).line(4, 148.5, 206, 148.5);
      doc.setLineDashPattern([], 0);
    }
    drawCard(
      doc,
      card,
      design,
      image,
      MARGIN + (place % 2) * (WIDTH + GAP),
      MARGIN + Math.floor(place / 2) * (HEIGHT + GAP),
    );
  }
  // Opens the print window as soon as the PDF is open.
  if (print) doc.autoPrint();
  return doc.output("blob");
};
